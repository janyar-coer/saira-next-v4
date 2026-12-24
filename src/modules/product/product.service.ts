// src/modules/product/product.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import {
  deleteProductById,
  findActiveProducts,
  findProductById,
  findProductBySlug,
  findProductsForManagement,
  insertProduct,
  updateProductById,
  type ListProductsFilter,
} from './product.repository';
import type { CreateProductInput, UpdateProductInput } from './product.schema';

function isDuplicateEntryError(err: unknown): boolean {
  const e = err as { code?: string; errno?: number } | null;
  return e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062;
}

function isRowReferencedError(err: unknown): boolean {
  const e = err as { code?: string; errno?: number } | null;
  return e?.code === 'ER_ROW_IS_REFERENCED_2' || e?.errno === 1451;
}

export const productService = {
  async listActive(
    page = 1,
    limit = 20,
    filter: { category?: string; search?: string; sortBy?: string } = {}
  ) {
    return findActiveProducts(page, limit, filter);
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

  async listForManagement(filter: Partial<ListProductsFilter>) {
    return findProductsForManagement({
      page: filter.page ?? 1,
      limit: filter.limit ?? 20,
      sellerId: filter.sellerId,
      includeInactive: filter.includeInactive ?? false,
      category: filter.category,
      search: filter.search,
      isFeatured: filter.isFeatured,
      isNew: filter.isNew,
      sortBy: filter.sortBy,
    });
  },

  async create(input: CreateProductInput) {
    try {
      return await withTransaction(async (conn) => {
        const id = await insertProduct(conn, input);
        const product = await findProductById(id, conn);
        if (!product) throw AppError.internal('خطا در بازیابی محصول');
        return product;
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

        const product = await findProductById(id, conn);
        if (!product) throw AppError.internal('خطا در بازیابی محصول');
        return product;
      });
    } catch (err) {
      if (isDuplicateEntryError(err)) {
        throw AppError.conflict('اسلاگ محصول تکراری است');
      }
      throw err;
    }
  },

  async delete(id: number): Promise<{ deleted: true; id: number }> {
    try {
      return await withTransaction(async (conn) => {
        const existing = await findProductById(id, conn);
        if (!existing) throw AppError.notFound('محصول یافت نشد');
        await deleteProductById(conn, id);
        return { deleted: true, id };
      });
    } catch (err) {
      if (isRowReferencedError(err)) {
        throw AppError.conflict(
          'این محصول در سفارشات استفاده شده و قابل حذف نیست؛ به‌جای حذف، آن را غیرفعال کنید'
        );
      }
      throw err;
    }
  },
};