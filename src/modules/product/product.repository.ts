// src/modules/product/product.repository.ts
import type {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import { ProductRow, toProductDTO, type ProductDTO } from './product.types';
import type { CreateProductInput, UpdateProductInput } from './product.schema';

export type DbExecutor = Pool | PoolConnection;

export async function findActiveProducts(
  page: number,
  limit: number,
  executor: DbExecutor = getPool()
): Promise<{ items: ProductDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (page - 1) * limit;

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM products WHERE is_active = 1`
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT id, seller_id, title, slug, description, price, stock, is_active, created_at, updated_at
     FROM products
     WHERE is_active = 1
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  return { items: rows.map(toProductDTO), total };
}

export async function findProductById(
  id: number,
  executor: DbExecutor = getPool()
): Promise<ProductDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT id, seller_id, title, slug, description, price, stock, is_active, created_at, updated_at
     FROM products
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows.length ? toProductDTO(rows[0]) : null;
}

/**
 * قفل ردیف‌های محصول داخل تراکنش (FOR UPDATE)
 * برای جلوگیری از خرید همزمان یک محصول توسط دو درخواست
 */
export async function findProductsForUpdate(
  conn: PoolConnection,
  ids: number[]
): Promise<ProductDTO[]> {
  const uniqueSortedIds = Array.from(new Set(ids)).sort((a, b) => a - b);
  if (uniqueSortedIds.length === 0) return [];

  const placeholders = uniqueSortedIds.map(() => '?').join(',');

  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT id, seller_id, title, slug, description, price, stock, is_active, created_at, updated_at
     FROM products
     WHERE id IN (${placeholders})
     ORDER BY id ASC
     FOR UPDATE`,
    uniqueSortedIds
  );

  return rows.map(toProductDTO);
}

export async function insertProduct(
  conn: PoolConnection,
  input: CreateProductInput
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO products (seller_id, title, slug, description, price, stock, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.sellerId ?? null,
      input.title,
      input.slug,
      input.description ?? null,
      input.price,
      input.stock,
      input.isActive ? 1 : 0,
    ] as any[]
  );

  return result.insertId;
}

export async function updateProductById(
  conn: PoolConnection,
  id: number,
  input: UpdateProductInput
): Promise<boolean> {
  const fields: string[] = [];
  const values: any[] = [];

  if (input.title !== undefined) {
    fields.push('title = ?');
    values.push(input.title);
  }
  if (input.slug !== undefined) {
    fields.push('slug = ?');
    values.push(input.slug);
  }
  if (input.description !== undefined) {
    fields.push('description = ?');
    values.push(input.description);
  }
  if (input.price !== undefined) {
    fields.push('price = ?');
    values.push(input.price);
  }
  if (input.stock !== undefined) {
    fields.push('stock = ?');
    values.push(input.stock);
  }
  if (input.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(input.isActive ? 1 : 0);
  }
  if (input.sellerId !== undefined) {
    fields.push('seller_id = ?');
    values.push(input.sellerId);
  }

  if (fields.length === 0) return false;

  values.push(id);

  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  return result.affectedRows > 0;
}

/**
 * کسر اتمیک موجودی با شرط stock >= quantity
 * حتی اگر دو درخواست همزمان برسند، فقط یکی موفق می‌شود
 */
export async function decrementProductStock(
  conn: PoolConnection,
  productId: number,
  quantity: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE products
     SET stock = stock - ?
     WHERE id = ? AND is_active = 1 AND stock >= ?`,
    [quantity, productId, quantity]
  );

  return result.affectedRows === 1;
}

export async function incrementProductStock(
  conn: PoolConnection,
  productId: number,
  quantity: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE products SET stock = stock + ? WHERE id = ?`,
    [quantity, productId]
  );

  return result.affectedRows === 1;
}
export async function findProductBySlug(
  slug: string,
  executor: DbExecutor = getPool()
): Promise<ProductDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT id, seller_id, title, slug, description, price, stock, is_active, created_at, updated_at
     FROM products
     WHERE slug = ?
     LIMIT 1`,
    [slug]
  );

  return rows.length ? toProductDTO(rows[0]) : null;
}
export interface ListProductsFilter {
  page: number;
  limit: number;
  sellerId?: number;
  includeInactive?: boolean;
}

export async function findProductsForManagement(
  filter: ListProductsFilter,
  executor: DbExecutor = getPool()
): Promise<{ items: ProductDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (filter.page - 1) * filter.limit;
  const conditions: string[] = [];
  const params: any[] = [];

  if (!filter.includeInactive) {
    conditions.push('is_active = 1');
  }
  if (filter.sellerId !== undefined) {
    conditions.push('seller_id = ?');
    params.push(filter.sellerId);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM products ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT id, seller_id, title, slug, description, price, stock, is_active, created_at, updated_at
     FROM products ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );

  return { items: rows.map(toProductDTO), total };
}