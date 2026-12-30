// src/modules/product/product.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { attachSkus } from './product.types';
import { listSkusByProductId } from '@/modules/inventory/sku.repository';
import {
  deleteProductById,
  findActiveProducts,
  findProductById,
  findProductBySlug,
  findProductsForManagement,
  insertProduct,
  listSkusByProductIdRaw,
  syncSkusForProduct,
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

async function loadProductWithSkus(
  productId: number,
  useConn?: any
): Promise<ReturnType<typeof attachSkus> | null> {
  const product = await findProductById(productId, useConn);
  if (!product) return null;
  const skus = await listSkusByProductId(productId, useConn);
  return attachSkus(product, skus);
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
    const skus = await listSkusByProductId(id);
    return attachSkus(product, skus);
  },

  async getBySlug(slug: string) {
    const product = await findProductBySlug(slug);
    if (!product) throw AppError.notFound('محصول یافت نشد');
    const skus = await listSkusByProductId(product.id);
    return attachSkus(product, skus);
  },

  async listForManagement(filter: Partial<ListProductsFilter>) {
    const result = await findProductsForManagement({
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

    // برای هر محصول، SKUها را هم اضافه کن (لیست مدیریتی)
    const withSkus = await Promise.all(
      result.items.map(async (p) => {
        const skus = await listSkusByProductId(p.id);
        return attachSkus(p, skus);
      })
    );

    return { items: withSkus, total: result.total };
  },

  async create(input: CreateProductInput) {
    try {
      return await withTransaction(async (conn) => {
        const productId = await insertProduct(conn, input);
        await syncSkusForProduct(conn, productId, {
          skus: input.skus,
          sizes: input.sizes,
          colors: input.colors,
        });

        const product = await findProductById(productId, conn);
        if (!product) throw AppError.internal('خطا در بازیابی محصول');
        const skus = await listSkusByProductIdRaw(conn, productId);
        return attachSkus(product, skus);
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
        if (!updated && !input.skus && !input.sizes && !input.colors) {
          throw AppError.badRequest('تغییری برای اعمال وجود ندارد');
        }

        // sync SKUs فقط اگر یکی از فیلدهای مربوطه در ورودی باشد
        if (input.skus !== undefined || input.sizes !== undefined || input.colors !== undefined) {
          await syncSkusForProduct(conn, id, {
            skus: input.skus,
            sizes: input.sizes,
            colors: input.colors,
          });
        }

        const product = await findProductById(id, conn);
        if (!product) throw AppError.internal('خطا در بازیابی محصول');
        const skus = await listSkusByProductIdRaw(conn, id);
        return attachSkus(product, skus);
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

// (اختیاری) helper export برای مصرف‌کنندگان دیگر
export { loadProductWithSkus };