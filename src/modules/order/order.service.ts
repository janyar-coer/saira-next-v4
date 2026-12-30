// src/modules/order/order.service.ts
import type { PoolConnection } from 'mysql2/promise';
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { logger } from '@/core/logger/logger';
import { configService } from '@/modules/store/config.service';
import { DEFAULT_RESERVATION_EXPIRY_MINUTES } from '@/domain/inventory';
import {
  OrderStatus,
  PaymentStatus,
  type OrderStatusType,
  type ShippingMethodType,
} from '@/domain/enums';
import { assertOrderTransition } from '@/domain/state-machine';
import { findProductsForUpdate } from '@/modules/product/product.repository';
import { reservationService } from '@/modules/inventory/reservation.service';
import type { ReserveItemInput } from '@/modules/inventory/reservation.types';
import {
  findOrderByCode,
  findOrderById,
  findOrderByIdForUpdate,
  findOrderItemsByOrderId,
  findStalePendingOrders,
  insertOrder,
  insertOrderItems,
  listAllOrders,
  listOrdersByUser,
  markOrderExpiredPaid,
  markOrderFailed,
  markOrderPaid,
  markOrderPaidAfterRebook,
  markReconciliationResolved,
  updateOrderStatus,
  updateReservationStatus,
  type InsertOrderItemData,
} from './order.repository';
import type { CreateOrderInput } from './order.schema';
import type { OrderWithItemsDTO } from './order.types';

const VALID_COUPONS: Record<string, number> = {
  SAIRA10: 0.1,
  OFF10: 0.1,
};

function generateOrderCode(): string {
  const now = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${now}-${rand}`;
}

function isTehran(province?: string | null, city?: string | null): boolean {
  const p = (province || '').trim();
  const c = (city || '').trim();
  return p.includes('تهران') || c.includes('تهران');
}

function computeShippingCost(_method: ShippingMethodType): number {
  return 0;
}

function computeDiscount(couponCode: string | undefined, subtotal: number): number {
  if (!couponCode) return 0;
  const rate = VALID_COUPONS[couponCode.trim().toUpperCase()];
  if (!rate) return 0;
  return Math.round(subtotal * rate);
}

async function getReservationExpiryMinutes(): Promise<number> {
  try {
    const raw = await configService.get('reservation_expiry_minutes');
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.min(n, 24 * 60) : DEFAULT_RESERVATION_EXPIRY_MINUTES;
  } catch {
    return DEFAULT_RESERVATION_EXPIRY_MINUTES;
  }
}

export const orderService = {
  async createOrder(
    userId: number | null,
    input: CreateOrderInput
  ): Promise<OrderWithItemsDTO> {
    if (
      input.shippingMethod === 'courier' &&
      !isTehran(input.shippingProvince, input.shippingCity)
    ) {
      throw AppError.badRequest('ارسال سریع فقط برای شهر تهران فعال است');
    }

    // 1) محاسبه‌ی زمان انقضای رزرو از config
    const expiryMinutes = await getReservationExpiryMinutes();

    // 2) ادغام آیتم‌های تکراری بر اساس SKU-key (productId + size + color)
    const skuKey = (pid: number, size: string, color: string) =>
      `${pid}::${size}::${color}`;
    const aggregated = new Map<
      string,
      { productId: number; size: string; color: string; quantity: number }
    >();
    for (const item of input.items) {
      const size = (item.size || '').trim();
      const color = (item.color || '').trim();
      const key = skuKey(item.productId, size, color);
      const existing = aggregated.get(key);
      if (existing) existing.quantity += item.quantity;
      else
        aggregated.set(key, {
          productId: item.productId,
          size,
          color,
          quantity: item.quantity,
        });
    }

    const productIds = Array.from(
      new Set(Array.from(aggregated.values()).map((a) => a.productId))
    ).sort((a, b) => a - b);

    return withTransaction(async (conn) => {
      // 3) قفل محصولات برای خواندن قیمت/فعال‌بودن
      const lockedProducts = await findProductsForUpdate(conn, productIds);
      if (lockedProducts.length !== productIds.length) {
        throw AppError.notFound('یکی از محصولات سبد خرید یافت نشد');
      }
      const productMap = new Map(lockedProducts.map((p) => [p.id, p]));

      // 4) ساخت آیتم‌های رزرو + محاسبه‌ی subtotal
      const items: ReserveItemInput[] = [];
      let subtotal = 0;
      for (const agg of Array.from(aggregated.values())) {
        const product = productMap.get(agg.productId);
        if (!product) throw AppError.notFound('محصول یافت نشد');
        if (!product.isActive) {
          throw AppError.conflict(`محصول «${product.title}» در حال حاضر فعال نیست`);
        }
        const unitPrice = Number(product.price);
        subtotal += unitPrice * agg.quantity;
        items.push({
          productId: agg.productId,
          productTitle: product.title,
          size: agg.size,
          color: agg.color,
          quantity: agg.quantity,
          unitPrice,
        });
      }

      const discountAmount = computeDiscount(input.couponCode, subtotal);
      const shippingCost = computeShippingCost(input.shippingMethod);
      const totalAmount = subtotal - discountAmount + shippingCost;
      if (totalAmount < 0) {
        throw AppError.badRequest('مبلغ نهایی سفارش نامعتبر است');
      }

      // 5) درج سفارش (get orderId)
      const orderId = await insertOrder(conn, {
        orderCode: generateOrderCode(),
        userId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        shippingProvince: input.shippingProvince,
        shippingCity: input.shippingCity,
        shippingAddress: input.shippingAddress,
        shippingPostal: input.shippingPostal,
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        shippingMethod: input.shippingMethod,
        paymentMethod: input.paymentMethod,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        reservationExpiryMinutes: expiryMinutes,
      });

      // 6) رزرو اتمیک SKUها
      const reserved = await reservationService.reserveOrderItems(conn, orderId, items);

      // 7) درج order_items با sku_id
      const orderItemsForInsert: InsertOrderItemData[] = reserved.map((r) => ({
        productId: r.productId,
        skuId: r.skuId,
        productTitle: r.productTitle,
        size: r.size,
        color: r.color,
        quantity: r.quantity,
        unitPrice: r.unitPrice,
        totalPrice: r.unitPrice * r.quantity,
      }));
      await insertOrderItems(conn, orderId, orderItemsForInsert);

      const order = await findOrderById(orderId, conn);
      const orderItems = await findOrderItemsByOrderId(orderId, conn);
      if (!order) throw AppError.internal('خطا در بازیابی سفارش');

      return { ...order, items: orderItems };
    });
  },

  async getOrderById(
    orderId: number,
    userId?: number
  ): Promise<OrderWithItemsDTO> {
    const order = await findOrderById(orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');
    if (userId !== undefined && order.userId !== userId) {
      throw AppError.notFound('سفارش یافت نشد');
    }
    const items = await findOrderItemsByOrderId(orderId);
    return { ...order, items };
  },

  async getOrderByCode(orderCode: string): Promise<OrderWithItemsDTO> {
    const order = await findOrderByCode(orderCode);
    if (!order) throw AppError.notFound('سفارش یافت نشد');
    const items = await findOrderItemsByOrderId(order.id);
    return { ...order, items };
  },

  async listUserOrders(
    userId: number,
    page = 1,
    limit = 20
  ): Promise<{ items: OrderWithItemsDTO[]; total: number }> {
    const { items: orders, total } = await listOrdersByUser(userId, page, limit);
    const withItems: OrderWithItemsDTO[] = [];
    for (const order of orders) {
      const items = await findOrderItemsByOrderId(order.id);
      withItems.push({ ...order, items });
    }
    return { items: withItems, total };
  },

  async listAllOrders(filter: {
    page?: number;
    limit?: number;
    status?: string;
    paymentStatus?: string;
    reservationStatus?: string;
    needsReconciliation?: boolean;
    search?: string;
  }): Promise<{ items: OrderWithItemsDTO[]; total: number }> {
    const { items: orders, total } = await listAllOrders({
      page: filter.page ?? 1,
      limit: filter.limit ?? 20,
      status: filter.status,
      paymentStatus: filter.paymentStatus,
      reservationStatus: filter.reservationStatus,
      needsReconciliation: filter.needsReconciliation,
      search: filter.search,
    });
    const withItems: OrderWithItemsDTO[] = [];
    for (const order of orders) {
      const items = await findOrderItemsByOrderId(order.id);
      withItems.push({ ...order, items });
    }
    return { items: withItems, total };
  },

  async cancelOrder(orderId: number, userId?: number): Promise<OrderWithItemsDTO> {
    return withTransaction(async (conn) => {
      const order = await findOrderByIdForUpdate(conn, orderId);
      if (!order) throw AppError.notFound('سفارش یافت نشد');
      if (userId !== undefined && order.userId !== userId) {
        throw AppError.notFound('سفارش یافت نشد');
      }

      // محافظت: سفارش پرداخت‌شده از API کاربر قابل لغو نیست
      if (order.status === OrderStatus.PAID || order.status === OrderStatus.PROCESSING) {
        throw AppError.conflict(
          'سفارش پرداخت‌شده از این مسیر قابل لغو نیست؛ برای هماهنگی با پشتیبانی تماس بگیرید'
        );
      }

      assertOrderTransition(order.status, OrderStatus.CANCELLED);

      if (order.reservationStatus === 'active') {
        await reservationService.releaseReservation(conn, orderId, 'cancel_by_user');
        await updateReservationStatus(conn, orderId, 'released');
      }

      await updateOrderStatus(conn, orderId, OrderStatus.CANCELLED);

      const items = await findOrderItemsByOrderId(orderId, conn);
      const updated = await findOrderById(orderId, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی سفارش');
      return { ...updated, items };
    });
  },

  async updateOrderStatusByAdmin(
    orderId: number,
    newStatus: OrderStatusType
  ): Promise<OrderWithItemsDTO> {
    return withTransaction(async (conn) => {
      const order = await findOrderByIdForUpdate(conn, orderId);
      if (!order) throw AppError.notFound('سفارش یافت نشد');
      assertOrderTransition(order.status, newStatus);

      if (newStatus === OrderStatus.CANCELLED) {
        if (order.reservationStatus === 'active') {
          await reservationService.releaseReservation(conn, orderId, 'admin_cancel');
          await updateReservationStatus(conn, orderId, 'released');
        } else if (order.reservationStatus === 'converted') {
          await reservationService.restoreConvertedStock(conn, orderId, 'admin_cancel');
          await updateReservationStatus(conn, orderId, 'released');
        }
      }

      await updateOrderStatus(conn, orderId, newStatus);
      const items = await findOrderItemsByOrderId(orderId, conn);
      const updated = await findOrderById(orderId, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی سفارش');
      return { ...updated, items };
    });
  },

  /**
   * تایید پرداخت موفق — Idempotent.
   * بر اساس reservation_status تصمیم می‌گیرد.
   */
  async confirmPaymentSuccess(
    conn: PoolConnection,
    orderId: number,
    trackId: string,
    paidAmount: number
  ): Promise<{ alreadyPaid: boolean; order: OrderWithItemsDTO }> {
    const order = await findOrderByIdForUpdate(conn, orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');

    // Idempotent: قبلاً پرداخت شده
    if (order.paymentStatus === PaymentStatus.PAID) {
      const items = await findOrderItemsByOrderId(orderId, conn);
      return { alreadyPaid: true, order: { ...order, items } };
    }

    if (Number(order.totalAmount) !== Number(paidAmount)) {
      throw AppError.conflict('مبلغ پرداخت‌شده با مبلغ سفارش مطابقت ندارد');
    }

    // Case 1: رزرو فعال → تبدیل به فروش
    if (order.reservationStatus === 'active') {
      if (order.status !== OrderStatus.PENDING) {
        throw AppError.conflict('وضعیت سفارش برای تایید پرداخت معتبر نیست');
      }
      assertOrderTransition(order.status, OrderStatus.PAID);
      await reservationService.convertReservation(conn, orderId);
      const updated = await markOrderPaid(conn, orderId, trackId);
      if (!updated) throw AppError.conflict('تغییر وضعیت سفارش به پرداخت‌شده ناموفق بود');

      const finalOrder = await findOrderById(orderId, conn);
      const items = await findOrderItemsByOrderId(orderId, conn);
      if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');
      return { alreadyPaid: false, order: { ...finalOrder, items } };
    }

    // Case 2: رزرو آزاد شده (cron لغو کرده) → تلاش برای بازرزرو
    if (order.reservationStatus === 'released') {
      const canRebook = await reservationService.tryRebookAndConvert(conn, orderId);
      if (canRebook) {
        const updated = await markOrderPaidAfterRebook(conn, orderId, trackId);
        if (!updated) throw AppError.internal('خطا در ثبت پرداخت پس از بازرزرو');
        const finalOrder = await findOrderById(orderId, conn);
        const items = await findOrderItemsByOrderId(orderId, conn);
        if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');
        return { alreadyPaid: false, order: { ...finalOrder, items } };
      }

      // نمی‌توان بازرزرو کرد → مغایرت
      logger.warn('Expired order paid — needs reconciliation', {
        orderId,
        trackId,
      });
      await markOrderExpiredPaid(
        conn,
        orderId,
        trackId,
        'پرداخت موفق پس از انقضای رزرو — موجودی قابل رزرو مجدد نبود؛ نیازمند استرداد وجه'
      );
      const finalOrder = await findOrderById(orderId, conn);
      const items = await findOrderItemsByOrderId(orderId, conn);
      if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');
      return { alreadyPaid: false, order: { ...finalOrder, items } };
    }

    // Case 3: قبلاً expired_paid علامت خورده → Idempotent
    if (order.reservationStatus === 'expired_paid') {
      const items = await findOrderItemsByOrderId(orderId, conn);
      return { alreadyPaid: false, order: { ...order, items } };
    }

    // Case 4: قبلاً converted (مثلاً markOrderPaid قبلی)
    const items = await findOrderItemsByOrderId(orderId, conn);
    return { alreadyPaid: true, order: { ...order, items } };
  },

  async confirmPaymentFailure(
    conn: PoolConnection,
    orderId: number,
    trackId?: string | null
  ): Promise<{ alreadyPaid: boolean; order: OrderWithItemsDTO }> {
    const order = await findOrderByIdForUpdate(conn, orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');
    const items = await findOrderItemsByOrderId(orderId, conn);

    if (order.paymentStatus === PaymentStatus.PAID) {
      return { alreadyPaid: true, order: { ...order, items } };
    }

    if (order.status === OrderStatus.PENDING && order.reservationStatus === 'active') {
      await reservationService.releaseReservation(conn, orderId, 'payment_failed');
      await markOrderFailed(conn, orderId, trackId ?? null);
    }

    const finalOrder = await findOrderById(orderId, conn);
    if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');
    return { alreadyPaid: false, order: { ...finalOrder, items } };
  },
  /**
   * حل مغایرت توسط ادمین.
   * - ابتدا چک می‌کند سفارش واقعاً needs_reconciliation=1 باشد
   * - سپس با توجه به resolution اعمال می‌کند
   * - بدون تغییر موجودی (چون در حالت expired_paid موجودی هرگز کسر نشده)
   */
  async resolveReconciliation(
    orderId: number,
    resolution: 'refunded' | 'manual_fulfill',
    note: string
  ): Promise<OrderWithItemsDTO> {
    return withTransaction(async (conn) => {
      const order = await findOrderByIdForUpdate(conn, orderId);
      if (!order) throw AppError.notFound('سفارش یافت نشد');
      if (!order.needsReconciliation) {
        throw AppError.conflict('این سفارش در وضعیت مغایرت نیست');
      }
      if (order.reservationStatus !== 'expired_paid') {
        throw AppError.conflict('این سفارش در وضعیت expired_paid نیست');
      }

      const ok = await markReconciliationResolved(conn, orderId, resolution, note);
      if (!ok) throw AppError.conflict('تغییر وضعیت مغایرت ناموفق بود');

      const items = await findOrderItemsByOrderId(orderId, conn);
      const updated = await findOrderById(orderId, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی سفارش');
      return { ...updated, items };
    });
  },
  async expireStalePendingOrders(
    limit = 100
  ): Promise<{ expiredCount: number; orderIds: number[] }> {
    const staleOrders = await findStalePendingOrders(limit);
    const orderIds: number[] = [];

    for (const stale of staleOrders) {
      try {
        const expired = await withTransaction(async (conn) => {
          const order = await findOrderByIdForUpdate(conn, stale.id);
          if (!order) return false;
          if (
            order.status !== OrderStatus.PENDING ||
            order.paymentStatus !== PaymentStatus.PENDING ||
            order.reservationStatus !== 'active'
          ) {
            return false;
          }
          await reservationService.releaseReservation(conn, order.id, 'expired');
          await updateReservationStatus(conn, order.id, 'released');
          await updateOrderStatus(conn, order.id, OrderStatus.CANCELLED);
          return true;
        });
        if (expired) orderIds.push(stale.id);
      } catch (err) {
        logger.error('Failed to expire stale order', {
          orderId: stale.id,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return { expiredCount: orderIds.length, orderIds };
  },
};