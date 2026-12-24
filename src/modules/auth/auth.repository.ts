// src/modules/auth/auth.repository.ts
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import {
  UserRow,
  toUserDTO,
  toUserInternalDTO,
  type UserDTO,
  type UserInternalDTO,
  type UserRole,
} from './auth.types';

const USER_COLUMNS =
  'id, phone, full_name, email, password_hash, role, permissions_json, is_active, token_version, last_login_at, created_at, updated_at';

export async function findUserByPhone(phone: string, conn?: PoolConnection): Promise<UserDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT ${USER_COLUMNS} FROM users WHERE phone = ? LIMIT 1`,
    [phone]
  );
  return rows.length ? toUserDTO(rows[0]) : null;
}

export async function findUserByPhoneInternal(phone: string, conn?: PoolConnection): Promise<UserInternalDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT ${USER_COLUMNS} FROM users WHERE phone = ? LIMIT 1`,
    [phone]
  );
  return rows.length ? toUserInternalDTO(rows[0]) : null;
}

export async function findUserById(id: number, conn?: PoolConnection): Promise<UserDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length ? toUserDTO(rows[0]) : null;
}

export async function findUserByIdInternal(id: number, conn?: PoolConnection): Promise<UserInternalDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length ? toUserInternalDTO(rows[0]) : null;
}

export async function createUserByPhone(
  conn: PoolConnection,
  phone: string,
  role: UserRole = 'customer'
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO users (phone, role, is_active) VALUES (?, ?, 1)`,
    [phone, role]
  );
  return result.insertId;
}

export async function updatePassword(userId: number, passwordHash: string, conn?: PoolConnection): Promise<void> {
  const executor = conn ?? getPool();
  await executor.execute(
    `UPDATE users SET password_hash = ? WHERE id = ?`,
    [passwordHash, userId]
  );
}

export async function incrementTokenVersion(userId: number, conn?: PoolConnection): Promise<number> {
  const executor = conn ?? getPool();
  await executor.execute(
    `UPDATE users SET token_version = token_version + 1 WHERE id = ?`,
    [userId]
  );
  const [rows] = await executor.execute<RowDataPacket[]>(
    `SELECT token_version FROM users WHERE id = ?`,
    [userId]
  );
  return Number(rows[0]?.token_version ?? 0);
}

export async function updateLastLogin(userId: number, conn?: PoolConnection): Promise<void> {
  const executor = conn ?? getPool();
  await executor.execute(
    `UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [userId]
  );
}

export async function setUserRole(userId: number, role: UserRole, conn?: PoolConnection): Promise<void> {
  const executor = conn ?? getPool();
  await executor.execute(`UPDATE users SET role = ? WHERE id = ?`, [role, userId]);
}

export async function listUsers(
  filter: { page: number; limit: number; role?: string },
  conn?: PoolConnection
): Promise<{ items: UserDTO[]; total: number }> {
  const executor = conn ?? getPool();
  const offset = (filter.page - 1) * filter.limit;
  const conditions: string[] = [];
  const params: any[] = [];
  if (filter.role) {
    conditions.push('role = ?');
    params.push(filter.role);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [countRows] = await executor.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM users ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);
  const [rows] = await executor.execute<UserRow[]>(
    `SELECT ${USER_COLUMNS} FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );
  return { items: rows.map(toUserDTO), total };
}