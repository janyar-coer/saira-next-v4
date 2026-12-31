// src/modules/order/order.repository.ts
import type {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import {
  OrderRow,
  OrderItemRow,
  toOrderDTO,
  toOrderItemDTO,
  type OrderDTO,
  type OrderItemDTO,
} from './order.types';
import type {
  OrderStatusType,
  PaymentMethodType,
  PaymentStatusType,
  ReservationStatusType,
  ShippingMethodType,
} from '@/domain/enums';

export type DbExecutor = Pool | PoolConnection;

const ORDER_COLUMNS = `
  id, order_code, user_id,
  customer_name, customer_phone,
  shipping_province, shipping_city, shipping_address, shipping_postal,
  subtotal, discount_amount, shipping_cost, total_amount,
  shipping_method, payment_method, track_id,
  status, payment_status, paid_at,
  reservation_status, reservation_expires_at,
  reservation_converted_at, reservation_released_at,
  needs_reconciliation, reconciliation_note,
  created_at, updated_at
`.replace(/\s+/g, ' ').trim();

export interface InsertOrderData {
  orderCode: string;
  userId: number | null;
  customerName: string;
  customerPhone: string;
  shippingProvince: string;
  shippingCity: string;
  shippingAddress: string;
  shippingPostal: string;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  shippingMethod: ShippingMethodType;
  paymentMethod: PaymentMethodType;
  status: OrderStatusType;
  paymentStatus: PaymentStatusType;
  reservationExpiryMinutes: number;
}

export async function insertOrder(
  conn: PoolConnection,
  data: InsertOrderData
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO orders
      (order_code, user_id,
       customer_name, customer_phone,
       shipping_province, shipping_city, shipping_address, shipping_postal,
       subtotal, discount_amount, shipping_cost, total_amount,
       shipping_method, payment_method, status, payment_status,
       reservation_status, reservation_expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active',
             DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [
      data.orderCode,
      data.userId,
      data.customerName,
      data.customerPhone,
      data.shippingProvince,
      data.shippingCity,
      data.shippingAddress,
      data.shippingPostal,
      data.subtotal,
      data.discountAmount,
      data.shippingCost,
      data.totalAmount,
      data.shippingMethod,
      data.paymentMethod,
      data.status,
      data.paymentStatus,
      data.reservationExpiryMinutes,
    ] as any[]
  );
  return result.insertId;
}

export interface InsertOrderItemData {
  productId: number;
  skuId: number;
  productTitle: string | null;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export async function insertOrderItems(
  conn: PoolConnection,
  orderId: number,
  items: InsertOrderItemData[]
): Promise<void> {
  if (!items.length) return;

  const placeholders = items.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
  const params: any[] = [];
  for (const it of items) {
    params.push(
      orderId,
      it.productId,
      it.skuId,
      it.productTitle,
      it.size,
      it.color,
      it.quantity,
      it.unitPrice,
      it.totalPrice
    );
  }

  await conn.execute(
    `INSERT INTO order_items
      (order_id, product_id, sku_id, product_title, size, color,
       quantity, unit_price, total_price)
     VALUES ${placeholders}`,
    params
  );
}

// -------------- Lookup --------------

export async function findOrderById(
  id: number,
  executor: DbExecutor = getPool()
): Promise<OrderDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length ? toOrderDTO(rows[0]) : null;
}

export async function findOrderByCode(
  orderCode: string,
  executor: DbExecutor = getPool()
): Promise<OrderDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders WHERE order_code = ? LIMIT 1`,
    [orderCode]
  );
  return rows.length ? toOrderDTO(rows[0]) : null;
}

export async function findOrderByIdForUpdate(
  conn: PoolConnection,
  id: number
): Promise<OrderDTO | null> {
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? LIMIT 1 FOR UPDATE`,
    [id]
  );
  return rows.length ? toOrderDTO(rows[0]) : null;
}

export async function findOrderItemsByOrderId(
  orderId: number,
  executor: DbExecutor = getPool()
): Promise<OrderItemDTO[]> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<OrderItemRow[]>(
    `SELECT id, order_id, product_id, sku_id, product_title, size, color,
            quantity, unit_price, total_price, created_at
     FROM order_items
     WHERE order_id = ?
     ORDER BY id ASC`,
    [orderId]
  );
  return rows.map(toOrderItemDTO);
}

export async function listOrdersByUser(
  userId: number,
  page: number,
  limit: number,
  executor: DbExecutor = getPool()
): Promise<{ items: OrderDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (page - 1) * limit;

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM orders WHERE user_id = ?`,
    [userId]
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  return { items: rows.map(toOrderDTO), total };
}

export interface ListAllOrdersFilter {
  page: number;
  limit: number;
  status?: string;
  paymentStatus?: string;
  reservationStatus?: string;
  needsReconciliation?: boolean;
  search?: string;
}

export async function listAllOrders(
  filter: ListAllOrdersFilter,
  executor: DbExecutor = getPool()
): Promise<{ items: OrderDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (filter.page - 1) * filter.limit;

  const conditions: string[] = [];
  const params: any[] = [];
  if (filter.status) {
    conditions.push('status = ?');
    params.push(filter.status);
  }
  if (filter.paymentStatus) {
    conditions.push('payment_status = ?');
    params.push(filter.paymentStatus);
  }
  if (filter.reservationStatus) {
    conditions.push('reservation_status = ?');
    params.push(filter.reservationStatus);
  }
  if (filter.needsReconciliation !== undefined) {
    conditions.push('needs_reconciliation = ?');
    params.push(filter.needsReconciliation ? 1 : 0);
  }
  if (filter.search) {
    conditions.push('(order_code LIKE ? OR customer_phone LIKE ? OR customer_name LIKE ?)');
    const like = `%${filter.search}%`;
    params.push(like, like, like);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM orders ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );

  return { items: rows.map(toOrderDTO), total };
}

export async function findStalePendingOrders(
  limit = 100,
  executor: DbExecutor = getPool()
): Promise<OrderDTO[]> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT ${ORDER_COLUMNS} FROM orders
     WHERE status = 'pending'
       AND payment_status = 'pending'
       AND reservation_status = 'active'
       AND reservation_expires_at IS NOT NULL
       AND reservation_expires_at < NOW()
     ORDER BY id ASC
     LIMIT ?`,
    [limit]
  );
  return rows.map(toOrderDTO);
}

// -------------- Status transitions --------------

export async function markOrderPaid(
  conn: PoolConnection,
  orderId: number,
  trackId: string
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET status = 'paid',
         payment_status = 'paid',
         track_id = ?,
         paid_at = CURRENT_TIMESTAMP,
         reservation_status = 'converted',
         reservation_converted_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'`,
    [trackId, orderId]
  );
  return result.affectedRows === 1;
}

/**
 * فروش مستقیم (پس از انقضا و بازرزرو موفق).
 * بدون قید status — چون سفارش ممکن است cancelled شده باشد.
 */
export async function markOrderPaidAfterRebook(
  conn: PoolConnection,
  orderId: number,
  trackId: string
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET status = 'paid',
         payment_status = 'paid',
         track_id = ?,
         paid_at = CURRENT_TIMESTAMP,
         reservation_status = 'converted',
         reservation_converted_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [trackId, orderId]
  );
  return result.affectedRows === 1;
}

/**
 * پرداخت موفق بعد از انقضا و عدم امکان بازرزرو → مغایرت.
 * status دست نمی‌خورد (معمولاً cancelled است)، ولی payment_status='paid' می‌شود.
 */
export async function markOrderExpiredPaid(
  conn: PoolConnection,
  orderId: number,
  trackId: string,
  note: string
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET payment_status = 'paid',
         track_id = ?,
         paid_at = CURRENT_TIMESTAMP,
         reservation_status = 'expired_paid',
         needs_reconciliation = 1,
         reconciliation_note = ?
     WHERE id = ?`,
    [trackId, note, orderId]
  );
  return result.affectedRows === 1;
}

export async function markOrderFailed(
  conn: PoolConnection,
  orderId: number,
  trackId?: string | null
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET status = 'failed',
         payment_status = 'failed',
         track_id = COALESCE(?, track_id),
         reservation_status = 'released',
         reservation_released_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'`,
    [trackId ?? null, orderId]
  );
  return result.affectedRows === 1;
}

export async function updateOrderStatus(
  conn: PoolConnection,
  orderId: number,
  status: OrderStatusType
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders SET status = ? WHERE id = ?`,
    [status, orderId]
  );
  return result.affectedRows === 1;
}

export async function updateReservationStatus(
  conn: PoolConnection,
  orderId: number,
  status: ReservationStatusType
): Promise<boolean> {
  const fields: string[] = ['reservation_status = ?'];
  const params: any[] = [status];
  if (status === 'converted') {
    fields.push('reservation_converted_at = CURRENT_TIMESTAMP');
  } else if (status === 'released') {
    fields.push('reservation_released_at = CURRENT_TIMESTAMP');
  }
  params.push(orderId);
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
  return result.affectedRows === 1;
}

export async function updateOrderTrackId(
  conn: PoolConnection,
  orderId: number,
  trackId: string
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders SET track_id = ? WHERE id = ?`,
    [trackId, orderId]
  );
  return result.affectedRows === 1;
}
/**
 * حل مغایرت (سفارش پرداخت‌شده‌ای که رزرو مجدد ممکن نبود).
 * - refunded: مبلغ به مشتری برگردانده شده → payment_status='refunded', status='cancelled'
 * - manual_fulfill: ادمین تصمیم گرفته دستی تحویل دهد → status='paid' حفظ می‌شود
 * فقط روی سفارش‌های needs_reconciliation=1 اثر دارد (Idempotent).
 */
export async function markReconciliationResolved(
  conn: PoolConnection,
  orderId: number,
  resolution: 'refunded' | 'manual_fulfill',
  note: string
): Promise<boolean> {
  if (resolution === 'refunded') {
    const [result] = await conn.execute<ResultSetHeader>(
      `UPDATE orders
       SET payment_status = 'refunded',
           status = 'cancelled',
           needs_reconciliation = 0,
           reconciliation_note = ?
       WHERE id = ? AND needs_reconciliation = 1`,
      [note, orderId]
    );
    return result.affectedRows === 1;
  }

  // manual_fulfill
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET needs_reconciliation = 0,
         reconciliation_note = ?
     WHERE id = ? AND needs_reconciliation = 1`,
    [note, orderId]
  );
  return result.affectedRows === 1;
}
export async function markOrderCancelled(
  conn: PoolConnection,
  orderId: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE orders
     SET status = 'cancelled',
         payment_status = CASE
           WHEN payment_status = 'pending' THEN 'failed'
           ELSE payment_status
         END
     WHERE id = ?`,
    [orderId]
  );
  return result.affectedRows === 1;
}