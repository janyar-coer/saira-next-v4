// src/modules/order/order.service.ts
import type { PoolConnection } from 'mysql2/promise';
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { logger } from '@/core/logger/logger';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  type OrderStatusType,
  type ShippingMethodType,
} from '@/domain/enums';
import { assertOrderTransition } from '@/domain/state-machine';
import { findProductsForUpdate } from '@/modules/product/product.repository';
import { inventoryService } from '@/modules/inventory/inventory.service';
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
  markOrderPaid,
  updateOrderStatus,
  type InsertOrderItemData,
} from './order.repository';
import type { CreateOrderInput } from './order.schema';
import type { OrderWithItemsDTO } from './order.types';

const FREE_SHIPPING_THRESHOLD = 2_000_000;

const VALID_COUPONS: Record<string, number> = {
  SAIRA10: 0.1,
  OFF10: 0.1,
};

function generateOrderCode(): string {
  const now = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${now}-${rand}`;
}

function computeShippingCost(
  shippingMethod: ShippingMethodType,
  subtotal: number
): number {
  if (shippingMethod === 'pickup') return 0;
  if (shippingMethod === 'post') {
    return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49000;
  }
  if (shippingMethod === 'courier') return 85000;
  return 0;
}

function computeDiscount(
  couponCode: string | undefined,
  subtotal: number
): number {
  if (!couponCode) return 0;
  const rate = VALID_COUPONS[couponCode.trim().toUpperCase()];
  if (!rate) return 0;
  return Math.round(subtotal * rate);
}

export const orderService = {
  async createOrder(
    userId: number | null,
    input: CreateOrderInput
  ): Promise<OrderWithItemsDTO> {
    return withTransaction(async (conn) => {
      const qtyByProduct = new Map<number, number>();
      for (const item of input.items) {
        qtyByProduct.set(
          item.productId,
          (qtyByProduct.get(item.productId) ?? 0) + item.quantity
        );
      }

      const sortedIds = Array.from(qtyByProduct.keys()).sort((a, b) => a - b);
      const lockedProducts = await findProductsForUpdate(conn, sortedIds);

      if (lockedProducts.length !== sortedIds.length) {
        throw AppError.notFound('یکی از محصولات سبد خرید یافت نشد');
      }

      const productMap = new Map(lockedProducts.map((p) => [p.id, p]));
      let subtotal = 0;
      const orderItems: InsertOrderItemData[] = [];

      for (const id of sortedIds) {
        const qty = qtyByProduct.get(id)!;
        const product = productMap.get(id)!;

        if (!product.isActive) {
          throw AppError.conflict(`محصول «${product.title}» در حال حاضر فعال نیست`);
        }

        const unitPrice = Number(product.price);
        const totalPrice = unitPrice * qty;
        subtotal += totalPrice;

        orderItems.push({
          productId: id,
          quantity: qty,
          unitPrice,
          totalPrice,
        });
      }

      await inventoryService.deductItems(
        conn,
        sortedIds.map((id) => ({
          productId: id,
          quantity: qtyByProduct.get(id)!,
        }))
      );

      const discountAmount = computeDiscount(input.couponCode, subtotal);
      const shippingCost = computeShippingCost(input.shippingMethod, subtotal);
      const totalAmount = subtotal - discountAmount + shippingCost;

      if (totalAmount < 0) {
        throw AppError.badRequest('مبلغ نهایی سفارش نامعتبر است');
      }

      const isCod = input.paymentMethod === PaymentMethod.COD;
      const initialStatus = isCod
        ? OrderStatus.PROCESSING
        : OrderStatus.PENDING;

      const orderId = await insertOrder(conn, {
        orderCode: generateOrderCode(),
        userId,
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        shippingMethod: input.shippingMethod,
        paymentMethod: input.paymentMethod,
        status: initialStatus,
        paymentStatus: PaymentStatus.PENDING,
      });

      await insertOrderItems(conn, orderId, orderItems);

      const order = await findOrderById(orderId, conn);
      const items = await findOrderItemsByOrderId(orderId, conn);
      if (!order) throw AppError.internal('خطا در بازیابی سفارش');

      return { ...order, items };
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
  }): Promise<{ items: OrderWithItemsDTO[]; total: number }> {
    const { items: orders, total } = await listAllOrders({
      page: filter.page ?? 1,
      limit: filter.limit ?? 20,
      status: filter.status,
      paymentStatus: filter.paymentStatus,
    });

    const withItems: OrderWithItemsDTO[] = [];
    for (const order of orders) {
      const items = await findOrderItemsByOrderId(order.id);
      withItems.push({ ...order, items });
    }

    return { items: withItems, total };
  },

  async cancelOrder(
    orderId: number,
    userId?: number
  ): Promise<OrderWithItemsDTO> {
    return withTransaction(async (conn) => {
      const order = await findOrderByIdForUpdate(conn, orderId);
      if (!order) throw AppError.notFound('سفارش یافت نشد');

      if (userId !== undefined && order.userId !== userId) {
        throw AppError.notFound('سفارش یافت نشد');
      }

      assertOrderTransition(order.status, OrderStatus.CANCELLED);

      const items = await findOrderItemsByOrderId(orderId, conn);

      await updateOrderStatus(conn, orderId, OrderStatus.CANCELLED);
      await inventoryService.restoreItems(
        conn,
        items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        }))
      );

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

      const items = await findOrderItemsByOrderId(orderId, conn);

      await updateOrderStatus(conn, orderId, newStatus);

      if (newStatus === OrderStatus.CANCELLED) {
        await inventoryService.restoreItems(
          conn,
          items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          }))
        );
      }

      const updated = await findOrderById(orderId, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی سفارش');
      return { ...updated, items };
    });
  },

  async confirmPaymentSuccess(
    conn: PoolConnection,
    orderId: number,
    trackId: string,
    paidAmount: number
  ): Promise<{ alreadyPaid: boolean; order: OrderWithItemsDTO }> {
    const order = await findOrderByIdForUpdate(conn, orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');

    if (
      order.status === OrderStatus.PAID ||
      order.paymentStatus === PaymentStatus.PAID
    ) {
      const items = await findOrderItemsByOrderId(orderId, conn);
      return { alreadyPaid: true, order: { ...order, items } };
    }

    if (
      order.status === OrderStatus.CANCELLED ||
      order.status === OrderStatus.FAILED
    ) {
      throw AppError.conflict('سفارش لغو یا ناموفق شده و قابل پرداخت نیست');
    }

    assertOrderTransition(order.status, OrderStatus.PAID);

    if (Number(order.totalAmount) !== Number(paidAmount)) {
      throw AppError.conflict('مبلغ پرداخت‌شده با مبلغ سفارش مطابقت ندارد');
    }

    const updated = await markOrderPaid(conn, orderId, trackId);
    if (!updated) {
      throw AppError.conflict('تغییر وضعیت سفارش به پرداخت‌شده ناموفق بود');
    }

    const finalOrder = await findOrderById(orderId, conn);
    const items = await findOrderItemsByOrderId(orderId, conn);
    if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');

    return { alreadyPaid: false, order: { ...finalOrder, items } };
  },

  async confirmPaymentFailure(
    conn: PoolConnection,
    orderId: number,
    trackId?: string | null
  ): Promise<{ alreadyPaid: boolean; order: OrderWithItemsDTO }> {
    const order = await findOrderByIdForUpdate(conn, orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');

    const items = await findOrderItemsByOrderId(orderId, conn);

    if (
      order.status === OrderStatus.PAID ||
      order.paymentStatus === PaymentStatus.PAID
    ) {
      return { alreadyPaid: true, order: { ...order, items } };
    }

    if (order.status === OrderStatus.PENDING) {
      await conn.execute(
        `UPDATE orders
         SET status = 'failed',
             payment_status = 'failed',
             track_id = COALESCE(?, track_id)
         WHERE id = ?`,
        [trackId ?? null, orderId]
      );

      await inventoryService.restoreItems(
        conn,
        items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        }))
      );
    }

    const finalOrder = await findOrderById(orderId, conn);
    if (!finalOrder) throw AppError.internal('خطا در بازیابی سفارش');

    return { alreadyPaid: false, order: { ...finalOrder, items } };
  },

  async expireStalePendingOrders(
    olderThanMinutes = 20,
    limit = 100
  ): Promise<{ expiredCount: number; orderIds: number[] }> {
    const staleOrders = await findStalePendingOrders(olderThanMinutes, limit);
    const orderIds: number[] = [];

    for (const stale of staleOrders) {
      try {
        const expired = await withTransaction(async (conn) => {
          const order = await findOrderByIdForUpdate(conn, stale.id);
          if (!order) return false;

          if (
            order.status !== OrderStatus.PENDING ||
            order.paymentStatus !== PaymentStatus.PENDING
          ) {
            return false;
          }

          const items = await findOrderItemsByOrderId(order.id, conn);

          await updateOrderStatus(conn, order.id, OrderStatus.CANCELLED);

          await inventoryService.restoreItems(
            conn,
            items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            }))
          );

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