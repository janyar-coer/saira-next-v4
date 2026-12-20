// src/modules/payment/payment.repository.ts
import type { ResultSetHeader } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import {
  OrderRow,
  toOrderDTO,
  type OrderDTO,
} from '@/modules/order/order.types';

/**
 * ذخیره trackId فقط اگر سفارش هنوز در وضعیت pending باشد
 */
export async function savePendingOrderTrackId(
  orderId: number,
  trackId: string
): Promise<boolean> {
  const [result] = await getPool().execute<ResultSetHeader>(
    `UPDATE orders
     SET track_id = ?
     WHERE id = ? AND status = 'pending' AND payment_status = 'pending'`,
    [trackId, orderId]
  );

  return result.affectedRows === 1;
}

export async function findOrderByTrackId(
  trackId: string
): Promise<OrderDTO | null> {
  const [rows] = await getPool().execute<OrderRow[]>(
    `SELECT id, order_code, user_id, subtotal, discount_amount, shipping_cost,
            total_amount, shipping_method, payment_method, track_id,
            status, payment_status, paid_at, created_at, updated_at
     FROM orders
     WHERE track_id = ?
     LIMIT 1`,
    [trackId]
  );

  return rows.length ? toOrderDTO(rows[0]) : null;
}