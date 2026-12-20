// src/modules/auth/auth.repository.ts
import type { PoolConnection, ResultSetHeader } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import { UserRow, toUserDTO, type UserDTO } from './auth.types';

export async function findUserByPhone(
  phone: string,
  conn?: PoolConnection
): Promise<UserDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT id, phone, full_name, email, role, is_active, created_at, updated_at
     FROM users
     WHERE phone = ?
     LIMIT 1`,
    [phone]
  );
  return rows.length ? toUserDTO(rows[0]) : null;
}

export async function findUserById(
  id: number,
  conn?: PoolConnection
): Promise<UserDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT id, phone, full_name, email, role, is_active, created_at, updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows.length ? toUserDTO(rows[0]) : null;
}

export async function createUserByPhone(
  conn: PoolConnection,
  phone: string
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO users (phone, role, is_active)
     VALUES (?, 'customer', 1)`,
    [phone]
  );
  return result.insertId;
}