// src/modules/seller/seller.repository.ts
import type { PoolConnection } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import {
  SellerRow,
  toSellerDTO,
  type SellerDTO,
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