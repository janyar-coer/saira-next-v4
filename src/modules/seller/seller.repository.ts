// src/modules/seller/seller.repository.ts
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import {
  SellerRow,
  toSellerDTO,
  type SellerDTO,
  type SellerStatus,
} from './seller.types';

export async function findSellerByUserId(
  userId: number,
  conn?: PoolConnection
): Promise<SellerDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<SellerRow[]>(
    `SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );
  return rows.length ? toSellerDTO(rows[0]) : null;
}

export async function findSellerById(
  id: number,
  conn?: PoolConnection
): Promise<SellerDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<SellerRow[]>(
    `SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows.length ? toSellerDTO(rows[0]) : null;
}

// ---------- Admin: sellers ----------

export async function listSellers(
  filter: { page: number; limit: number; status?: string },
  conn?: PoolConnection
): Promise<{ items: SellerDTO[]; total: number }> {
  const executor = conn ?? getPool();
  const offset = (filter.page - 1) * filter.limit;

  const conditions: string[] = [];
  const params: any[] = [];

  if (filter.status) {
    conditions.push('status = ?');
    params.push(filter.status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await executor.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM sellers ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await executor.execute<SellerRow[]>(
    `SELECT id, user_id, shop_name, status, created_at, updated_at
     FROM sellers ${where}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );

  return { items: rows.map(toSellerDTO), total };
}

export async function updateSellerStatus(
  conn: PoolConnection,
  sellerId: number,
  status: SellerStatus
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE sellers SET status = ? WHERE id = ?`,
    [status, sellerId]
  );
  return result.affectedRows === 1;
}