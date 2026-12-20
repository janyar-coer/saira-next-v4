// src/modules/product/product.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import {
  findActiveProducts,
  findProductById,
  findProductBySlug,
  findProductsForManagement,
  insertProduct,
  updateProductById,
} from './product.repository';
import type { CreateProductInput, UpdateProductInput } from './product.schema';

function isDuplicateEntryError(err: unknown): boolean {
  const e = err as { code?: string; errno?: number } | null;
  return e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062;
}

export const productService = {
  async listActive(page = 1, limit = 20) {
    return findActiveProducts(page, limit);
  },

  async listForManagement(filter: {
    page?: number;
    limit?: number;
    sellerId?: number;
    includeInactive?: boolean;
  }) {
    return findProductsForManagement({
      page: filter.page ?? 1,
      limit: filter.limit ?? 20,
      sellerId: filter.sellerId,
      includeInactive: filter.includeInactive ?? false,
    });
  },

  async getById(id: number) {
    const product = await findProductById(id);
    if (!product) throw AppError.notFound('محصول یافت نشد');
    return product;
  },

  async getBySlug(slug: string) {
    const product = await findProductBySlug(slug);
    if (!product) throw AppError.notFound('محصول یافت نشد');
    return product;
  },

  async create(input: CreateProductInput) {
    try {
      return await withTransaction(async (conn) => {
        const id = await insertProduct(conn, input);
        return { id };
      });
    } catch (err) {
      if (isDuplicateEntryError(err)) {
        throw AppError.conflict('اسلاگ محصول تکراری است');
      }
      throw err;
    }
  },

  async update(id: number, input: UpdateProductInput) {
    try {
      return await withTransaction(async (conn) => {
        const existing = await findProductById(id, conn);
        if (!existing) throw AppError.notFound('محصول یافت نشد');

        const updated = await updateProductById(conn, id, input);
        if (!updated) throw AppError.badRequest('تغییری برای اعمال وجود ندارد');

        return { id };
      });
    } catch (err) {
      if (isDuplicateEntryError(err)) {
        throw AppError.conflict('اسلاگ محصول تکراری است');
      }
      throw err;
    }
  },
};