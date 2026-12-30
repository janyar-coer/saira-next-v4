// src/modules/product/product.repository.ts
import type {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import { ProductRow, toProductDTO, type ProductDTO } from './product.types';
import {
  SkuRow,
  toSkuDTO,
  type SkuDTO,
} from '@/modules/inventory/sku.types';
import type {
  CreateProductInput,
  ProductSkuInput,
  UpdateProductInput,
} from './product.schema';

export type DbExecutor = Pool | PoolConnection;

const PRODUCT_COLUMNS = `
  id, seller_id, title, slug, description, short_desc, category, brand, sku,
  price, old_price, sale_price, low_stock,
  is_active, featured, is_new,
  images_json, image_url, sizes_json, colors_json,
  material, weight, dimensions, origin, care, features,
  seo_title, seo_description, keywords, image_alt, tags, preparation,
  allow_comments, show_stock,
  created_at, updated_at
`.replace(/\s+/g, ' ').trim();

const SKU_COLUMNS =
  'id, product_id, size, color, sku_code, price_override, stock_quantity, reserved_quantity, is_active, created_at, updated_at';

// -------------- Storefront queries --------------

export async function findActiveProducts(
  page: number,
  limit: number,
  filter: { category?: string; search?: string; sortBy?: string } = {},
  executor: DbExecutor = getPool()
): Promise<{ items: ProductDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (page - 1) * limit;

  const conditions: string[] = ['is_active = 1'];
  const params: any[] = [];

  if (filter.category) {
    conditions.push('category = ?');
    params.push(filter.category);
  }
  if (filter.search) {
    conditions.push('(title LIKE ? OR slug LIKE ? OR short_desc LIKE ?)');
    const like = `%${filter.search}%`;
    params.push(like, like, like);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM products ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  let orderBy = 'id DESC';
  if (filter.sortBy === 'oldest') orderBy = 'id ASC';
  else if (filter.sortBy === 'price-asc') orderBy = 'price ASC';
  else if (filter.sortBy === 'price-desc') orderBy = 'price DESC';

  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT ${PRODUCT_COLUMNS} FROM products ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const dtos = rows.map(toProductDTO);
  return { items: dtos, total };
}

export async function findProductById(
  id: number,
  executor: DbExecutor = getPool()
): Promise<ProductDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length ? toProductDTO(rows[0]) : null;
}

export async function findProductBySlug(
  slug: string,
  executor: DbExecutor = getPool()
): Promise<ProductDTO | null> {
  const conn = executor as PoolConnection;
  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = ? LIMIT 1`,
    [slug]
  );
  return rows.length ? toProductDTO(rows[0]) : null;
}

/**
 * قفل محصولات برای تراکنش سفارش (جلوگیری از تغییر قیمت/فعال‌بودن حین ساخت سفارش).
 * رزرو SKUها در `reservationService.reserveOrderItems` انجام می‌شود.
 */
export async function findProductsForUpdate(
  conn: PoolConnection,
  ids: number[]
): Promise<ProductDTO[]> {
  const uniqueSortedIds = Array.from(new Set(ids)).sort((a, b) => a - b);
  if (uniqueSortedIds.length === 0) return [];

  const placeholders = uniqueSortedIds.map(() => '?').join(',');
  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT ${PRODUCT_COLUMNS}
     FROM products
     WHERE id IN (${placeholders})
     ORDER BY id ASC
     FOR UPDATE`,
    uniqueSortedIds
  );
  return rows.map(toProductDTO);
}

// -------------- Management (admin / seller) --------------

export interface ListProductsFilter {
  page: number;
  limit: number;
  sellerId?: number;
  includeInactive?: boolean;
  category?: string;
  search?: string;
  isFeatured?: boolean;
  isNew?: boolean;
  sortBy?: 'newest' | 'oldest' | 'price-asc' | 'price-desc';
}

export async function findProductsForManagement(
  filter: ListProductsFilter,
  executor: DbExecutor = getPool()
): Promise<{ items: ProductDTO[]; total: number }> {
  const conn = executor as PoolConnection;
  const offset = (filter.page - 1) * filter.limit;

  const conditions: string[] = [];
  const params: any[] = [];

  if (!filter.includeInactive) conditions.push('is_active = 1');
  if (filter.sellerId !== undefined) {
    conditions.push('seller_id = ?');
    params.push(filter.sellerId);
  }
  if (filter.category) {
    conditions.push('category = ?');
    params.push(filter.category);
  }
  if (filter.search) {
    conditions.push('(title LIKE ? OR slug LIKE ? OR sku LIKE ?)');
    const like = `%${filter.search}%`;
    params.push(like, like, like);
  }
  if (filter.isFeatured !== undefined) {
    conditions.push('featured = ?');
    params.push(filter.isFeatured ? 1 : 0);
  }
  if (filter.isNew !== undefined) {
    conditions.push('is_new = ?');
    params.push(filter.isNew ? 1 : 0);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM products ${where}`,
    params
  );
  const total = Number(countRows[0]?.total ?? 0);

  let orderBy = 'id DESC';
  if (filter.sortBy === 'oldest') orderBy = 'id ASC';
  else if (filter.sortBy === 'price-asc') orderBy = 'price ASC';
  else if (filter.sortBy === 'price-desc') orderBy = 'price DESC';

  const [rows] = await conn.execute<ProductRow[]>(
    `SELECT ${PRODUCT_COLUMNS} FROM products ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, filter.limit, offset]
  );

  return { items: rows.map(toProductDTO), total };
}

// -------------- Mutations on products --------------

export async function insertProduct(
  conn: PoolConnection,
  input: CreateProductInput
): Promise<number> {
  const images = input.images ?? [];
  const imageUrl = images[0] ?? null;

  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO products (
       seller_id, title, slug, description, short_desc, category, brand, sku,
       price, old_price, sale_price, low_stock,
       is_active, featured, is_new,
       images_json, image_url, sizes_json, colors_json,
       material, weight, dimensions, origin, care, features,
       seo_title, seo_description, keywords, image_alt, tags, preparation,
       allow_comments, show_stock
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.sellerId ?? null,
      input.title,
      input.slug,
      input.description ?? null,
      input.shortDesc ?? null,
      input.category ?? 'پوشاک',
      input.brand ?? 'سایرا شاپ',
      input.sku ?? null,
      input.price ?? 0,
      input.oldPrice ?? 0,
      input.salePrice ?? 0,
      input.lowStock ?? 3,
      input.isActive ? 1 : 0,
      input.featured ? 1 : 0,
      input.isNew ? 1 : 0,
      JSON.stringify(images),
      imageUrl,
      JSON.stringify(input.sizes ?? []),
      JSON.stringify(input.colors ?? []),
      input.material ?? null,
      input.weight ?? null,
      input.dimensions ?? null,
      input.origin ?? null,
      input.care ?? null,
      input.features ?? null,
      input.seoTitle ?? null,
      input.seoDescription ?? null,
      input.keywords ?? null,
      input.imageAlt ?? null,
      input.tags ?? null,
      input.preparation ?? null,
      input.allowComments ? 1 : 0,
      input.showStock ? 1 : 0,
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

  const scalarPairs: Array<[keyof UpdateProductInput, string, (v: any) => any]> = [
    ['title', 'title = ?', (v) => v],
    ['slug', 'slug = ?', (v) => v],
    ['description', 'description = ?', (v) => v ?? null],
    ['shortDesc', 'short_desc = ?', (v) => v ?? null],
    ['category', 'category = ?', (v) => v],
    ['brand', 'brand = ?', (v) => v],
    ['sku', 'sku = ?', (v) => v ?? null],
    ['price', 'price = ?', (v) => v],
    ['oldPrice', 'old_price = ?', (v) => v],
    ['salePrice', 'sale_price = ?', (v) => v],
    ['lowStock', 'low_stock = ?', (v) => v],
    ['isActive', 'is_active = ?', (v) => (v ? 1 : 0)],
    ['featured', 'featured = ?', (v) => (v ? 1 : 0)],
    ['isNew', 'is_new = ?', (v) => (v ? 1 : 0)],
    ['material', 'material = ?', (v) => v ?? null],
    ['weight', 'weight = ?', (v) => v ?? null],
    ['dimensions', 'dimensions = ?', (v) => v ?? null],
    ['origin', 'origin = ?', (v) => v ?? null],
    ['care', 'care = ?', (v) => v ?? null],
    ['features', 'features = ?', (v) => v ?? null],
    ['seoTitle', 'seo_title = ?', (v) => v ?? null],
    ['seoDescription', 'seo_description = ?', (v) => v ?? null],
    ['keywords', 'keywords = ?', (v) => v ?? null],
    ['imageAlt', 'image_alt = ?', (v) => v ?? null],
    ['tags', 'tags = ?', (v) => v ?? null],
    ['preparation', 'preparation = ?', (v) => v ?? null],
    ['allowComments', 'allow_comments = ?', (v) => (v ? 1 : 0)],
    ['showStock', 'show_stock = ?', (v) => (v ? 1 : 0)],
    ['sellerId', 'seller_id = ?', (v) => v ?? null],
  ];

  for (const [key, sql, transform] of scalarPairs) {
    const val = (input as any)[key];
    if (val !== undefined) {
      fields.push(sql);
      values.push(transform(val));
    }
  }

  if (input.sizes !== undefined) {
    fields.push('sizes_json = ?');
    values.push(JSON.stringify(input.sizes));
  }
  if (input.colors !== undefined) {
    fields.push('colors_json = ?');
    values.push(JSON.stringify(input.colors));
  }
  if (input.images !== undefined) {
    fields.push('images_json = ?');
    values.push(JSON.stringify(input.images));
    fields.push('image_url = ?');
    values.push(input.images[0] ?? null);
  }

  if (fields.length === 0) return false;

  values.push(id);
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return result.affectedRows > 0;
}

export async function deleteProductById(
  conn: PoolConnection,
  id: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `DELETE FROM products WHERE id = ?`,
    [id]
  );
  return result.affectedRows === 1;
}

// -------------- SKU management (برای product.service) --------------

export async function listSkusByProductIdRaw(
  conn: PoolConnection,
  productId: number
): Promise<SkuDTO[]> {
  const [rows] = await conn.execute<SkuRow[]>(
    `SELECT ${SKU_COLUMNS} FROM product_skus
     WHERE product_id = ?
     ORDER BY id ASC`,
    [productId]
  );
  return rows.map(toSkuDTO);
}

export async function insertSku(
  conn: PoolConnection,
  productId: number,
  input: ProductSkuInput
): Promise<number> {
  const [result] = await conn.execute<ResultSetHeader>(
    `INSERT INTO product_skus
      (product_id, size, color, sku_code, price_override, stock_quantity, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      input.size ?? '',
      input.color ?? '',
      input.skuCode ?? null,
      input.priceOverride ?? null,
      input.stockQuantity ?? 0,
      input.isActive === false ? 0 : 1,
    ]
  );
  return result.insertId;
}

export async function updateSkuById(
  conn: PoolConnection,
  skuId: number,
  input: Partial<ProductSkuInput>
): Promise<boolean> {
  const fields: string[] = [];
  const values: any[] = [];

  if (input.skuCode !== undefined) {
    fields.push('sku_code = ?');
    values.push(input.skuCode ?? null);
  }
  if (input.priceOverride !== undefined) {
    fields.push('price_override = ?');
    values.push(input.priceOverride ?? null);
  }
  if (input.stockQuantity !== undefined) {
    fields.push('stock_quantity = ?');
    values.push(input.stockQuantity);
  }
  if (input.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(input.isActive ? 1 : 0);
  }

  if (fields.length === 0) return false;

  values.push(skuId);
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE product_skus SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return result.affectedRows > 0;
}

export async function deactivateSkuById(
  conn: PoolConnection,
  skuId: number
): Promise<boolean> {
  const [result] = await conn.execute<ResultSetHeader>(
    `UPDATE product_skus SET is_active = 0 WHERE id = ?`,
    [skuId]
  );
  return result.affectedRows > 0;
}

// -------------- helpers --------------

function generateSkusFromMeta(
  sizes: string[] | undefined,
  colors: { name: string; hex: string }[] | undefined
): ProductSkuInput[] {
  const sizeList = (sizes ?? []).filter((s) => s && s.trim());
  const colorList = (colors ?? [])
    .map((c) => (c?.name || '').trim())
    .filter((n) => n);

  if (!sizeList.length && !colorList.length) {
    return [{ size: '', color: '', stockQuantity: 0, isActive: true }];
  }

  const sizesToUse = sizeList.length ? sizeList : [''];
  const colorsToUse = colorList.length ? colorList : [''];

  const out: ProductSkuInput[] = [];
  for (const size of sizesToUse) {
    for (const color of colorsToUse) {
      out.push({ size, color, stockQuantity: 0, isActive: true });
    }
  }
  return out;
}

/**
 * همگام‌سازی SKUهای محصول با ورودی جدید.
 * - اگر input.skus داده شده → از آن‌ها استفاده می‌شود
 * - وگرنه → از sizes × colors با stock=0 ساخته می‌شود
 * - SKUهای موجود که در ورودی نیستند → غیرفعال (is_active=0) می‌شوند (نه حذف، به‌خاطر FK)
 * - SKUهای جدید → insert
 * - SKUهای موجود که در ورودی هستند → update
 */
export async function syncSkusForProduct(
  conn: PoolConnection,
  productId: number,
  input: {
    skus?: ProductSkuInput[];
    sizes?: string[];
    colors?: { name: string; hex: string }[];
  }
): Promise<void> {
  const existing = await listSkusByProductIdRaw(conn, productId);
  const existingByKey = new Map<string, SkuDTO>();
  for (const s of existing) {
    existingByKey.set(`${s.size}::${s.color}`, s);
  }

  const desired: ProductSkuInput[] =
    input.skus && input.skus.length > 0
      ? input.skus
      : generateSkusFromMeta(input.sizes, input.colors);

  const desiredByKey = new Map<string, ProductSkuInput>();
  for (const d of desired) {
    desiredByKey.set(`${d.size}::${d.color}`, d);
  }

  // 1) deactivate removed
  for (const ex of existing) {
    const key = `${ex.size}::${ex.color}`;
    if (!desiredByKey.has(key) && ex.isActive) {
      await deactivateSkuById(conn, ex.id);
    }
  }

  // 2) upsert desired
  for (const d of desired) {
    const key = `${d.size}::${d.color}`;
    const ex = existingByKey.get(key);
    if (ex) {
      await updateSkuById(conn, ex.id, {
        skuCode: d.skuCode,
        priceOverride: d.priceOverride,
        stockQuantity: d.stockQuantity,
        isActive: d.isActive !== false,
      });
    } else {
      await insertSku(conn, productId, d);
    }
  }
}