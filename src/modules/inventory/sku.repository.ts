// src/modules/inventory/sku.repository.ts
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import { SkuRow, toSkuDTO, type SkuDTO } from './sku.types';
import type { LedgerEntryInput } from '@/domain/inventory';

const SKU_COLUMNS =
  'id, product_id, size, color, sku_code, price_override, stock_quantity, reserved_quantity, is_active, created_at, updated_at';

export async function findSkuByCombo(
  conn: PoolConnection,
  productId: number,
  size: string,
  color: string
): Promise<SkuDTO | null> {
  const [rows] = await conn.execute<SkuRow[]>(
    `SELECT ${SKU_COLUMNS} FROM product_skus
     WHERE product_id = ? AND size = ? AND color = ? AND is_active = 1
     LIMIT 1`,
    [productId, size, color]
  );
  return rows.length ? toSkuDTO(rows[0]) : null;
}

export async function lockSkusByIds(
  conn: PoolConnection,
  ids: number[]
): Promise<SkuDTO[]> {
  const uniqueSorted = Array.from(new Set(ids)).sort((a, b) => a - b);
  if (!uniqueSorted.length) return [];
  const placeholders = uniqueSorted.map(() => '?').join(',');
  const [rows] = await conn.execute<SkuRow[]>(
    `SELECT ${SKU_COLUMNS} FROM product_skus
     WHERE id IN (${placeholders})
     ORDER BY id ASC
     FOR UPDATE`,
    uniqueSorted
  );
  return rows.map(toSkuDTO);
}

export async function listSkusByProductId(
  productId: number,
  conn?: PoolConnection
): Promise<SkuDTO[]> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<SkuRow[]>(
    `SELECT ${SKU_COLUMNS} FROM product_skus
     WHERE product_id = ?
     ORDER BY size ASC, color ASC`,
    [productId]
  );
  return rows.map(toSkuDTO);
}

export async function updateReservedQuantity(
  conn: PoolConnection,
  skuId: number,
  newReserved: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE product_skus SET reserved_quantity = ? WHERE id = ?`,
    [newReserved, skuId]
  );
  return result.affectedRows === 1;
}

export async function updateStockAndReserved(
  conn: PoolConnection,
  skuId: number,
  newStock: number,
  newReserved: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE product_skus SET stock_quantity = ?, reserved_quantity = ? WHERE id = ?`,
    [newStock, newReserved, skuId]
  );
  return result.affectedRows === 1;
}

export async function insertLedgerEntry(
  conn: PoolConnection,
  entry: LedgerEntryInput
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO inventory_ledger
      (sku_id, product_id, order_id, order_item_id, entry_type, quantity,
       stock_quantity_after, reserved_quantity_after, reason, actor_user_id, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.skuId,
      entry.productId,
      entry.orderId ?? null,
      entry.orderItemId ?? null,
      entry.entryType,
      entry.quantity,
      entry.stockQuantityAfter,
      entry.reservedQuantityAfter,
      entry.reason ?? null,
      entry.actorUserId ?? null,
      entry.metadata ? JSON.stringify(entry.metadata) : null,
    ]
  );
  return result.insertId;
}

export async function getLedgerByOrderId(
  orderId: number,
  conn?: PoolConnection
): Promise<RowDataPacket[]> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<RowDataPacket[]>(
    `SELECT * FROM inventory_ledger WHERE order_id = ? ORDER BY id ASC`,
    [orderId]
  );
  return rows;
}