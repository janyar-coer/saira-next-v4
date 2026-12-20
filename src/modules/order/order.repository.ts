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
  ShippingMethodType,
} from '@/domain/enums';

export type DbExecutor = Pool | PoolConnection;

export interface InsertOrderData {
  orderCode: string;
  userId: number | null;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  shippingMethod: ShippingMethodType;
  paymentMethod: PaymentMethodType;
  status: OrderStatusType;
  paymentStatus: PaymentStatusType;
}

export interface InsertOrderItemData {
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export async function insertOrder(
  conn: PoolConnection,
  data: InsertOrderData
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO orders
      (order_code, user_id, subtotal, discount_amount, shipping_cost, total_amount,
       shipping_method, payment_method, status, payment_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.orderCode,
      data.userId,
      data.subtotal,
      data.discountAmount,
      data.shippingCost,
      data.totalAmount,
      data.shippingMethod,
      data.paymentMethod,
      data.status,
      data.paymentStatus,
    ] as any[]
  );

  return result.insertId;
}

export async function insertOrderItems(
  conn: PoolConnection,
  orderId: number,
  items: InsertOrderItemData[]
): Promise<void> {
  if (items.length === 0) return;

  const placeholders = items
    .map(() => '(?, ?, ?, ?, ?)')
    .join(', ');

  const params: any[] = [];
  for (const item of items) {
    params.push(
      orderId,
      item.productId,
      item.quantity,
      item.unitPrice,
      item.totalPrice
    );
  }

  await conn.execute(
    `INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price)
     VALUES ${placeholders}`,
    params
  );
}

export async function findOrderById(
  id: number,
  executor: DbExecutor = getPool()
): Promise<OrderDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE id = ?
     LIMIT 1`,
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
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE order_code = ?
     LIMIT 1`,
    [orderCode]
  );

  return rows.length ? toOrderDTO(rows[0]) : null;
}

export async function findOrderByIdForUpdate(
  conn: PoolConnection,
  id: number
): Promise<OrderDTO | null> {
  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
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
    `SELECT id, order_id, product_id, quantity, unit_price, total_price, created_at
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
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE user_id = ?
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );

  return { items: rows.map(toOrderDTO), total };
}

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
         paid_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'`,
    [trackId, orderId]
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
         track_id = COALESCE(?, track_id)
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
export async function findStalePendingOrders(
  olderThanMinutes: number,
  limit = 100,
  executor: DbExecutor = getPool()
): Promise<OrderDTO[]> {
  const conn = executor as PoolConnection;
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);

  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE status = 'pending'
       AND payment_status = 'pending'
       AND payment_method = 'zibal'
       AND created_at < ?
     ORDER BY id ASC
     LIMIT ?`,
    [cutoff, limit]
  );

  return rows.map(toOrderDTO);
}
// ---------- Admin: list all orders ----------

export interface ListAllOrdersFilter {
  page: number;
  limit: number;
  status?: string;
  paymentStatus?: string;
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

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM orders ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await conn.execute<OrderRow[]>(
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders ${where}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );

  return { items: rows.map(toOrderDTO), total };
}