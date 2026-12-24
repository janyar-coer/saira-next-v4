// src/modules/store/config.repository.ts
import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';

export async function getConfigValue(key: string): Promise<string | null> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT config_value FROM store_config WHERE config_key = ? LIMIT 1`,
    [key]
  );
  return rows[0]?.config_value ?? null;
}

export async function setConfigValue(key: string, value: string | null): Promise<void> {
  await getPool().execute(
    `INSERT INTO store_config (config_key, config_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
    [key, value]
  );
}

export async function getAllConfigValues(): Promise<Record<string, string>> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT config_key, config_value FROM store_config`
  );
  const out: Record<string, string> = {};
  for (const r of rows as any[]) out[r.config_key] = r.config_value;
  return out;
}

export async function deleteConfigValue(key: string): Promise<void> {
  await getPool().execute(
    `DELETE FROM store_config WHERE config_key = ?`,
    [key]
  );
}