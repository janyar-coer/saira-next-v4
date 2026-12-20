// src/modules/inventory/inventory.service.ts
import type { PoolConnection } from 'mysql2/promise';
import { AppError } from '@/core/http/app-error';
import {
  decrementProductStock,
  findProductsForUpdate,
  incrementProductStock,
} from '@/modules/product/product.repository';

export interface InventoryItem {
  productId: number;
  quantity: number;
}

export const inventoryService = {
  /**
   * کاهش اتمیک موجودی چند محصول داخل تراکنش
   * - محصولات تکراری ادغام می‌شوند
   * - ردیف‌ها با FOR UPDATE قفل می‌شوند
   * - اگر موجودی کافی نباشد کل تراکنش Rollback می‌شود
   */
  async deductItems(conn: PoolConnection, items: InventoryItem[]): Promise<void> {
    if (!items.length) return;

    const merged = new Map<number, number>();

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(productId) || productId <= 0) {
        throw AppError.badRequest('شناسه محصول نامعتبر است');
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw AppError.badRequest('تعداد محصول نامعتبر است');
      }

      merged.set(productId, (merged.get(productId) ?? 0) + quantity);
    }

    const sortedIds = Array.from(merged.keys()).sort((a, b) => a - b);

    // قفل کردن محصولات به ترتیب صعودی برای جلوگیری از Deadlock
    const lockedProducts = await findProductsForUpdate(conn, sortedIds);

    if (lockedProducts.length !== sortedIds.length) {
      throw AppError.notFound('یکی از محصولات سفارش یافت نشد');
    }

    const productMap = new Map(lockedProducts.map((p) => [p.id, p]));

    for (const id of sortedIds) {
      const qty = merged.get(id)!;
      const product = productMap.get(id)!;

      if (!product.isActive) {
        throw AppError.conflict(`محصول «${product.title}» در حال حاضر فعال نیست`);
      }

      if (product.stock < qty) {
        throw AppError.conflict(`موجودی محصول «${product.title}» کافی نیست`);
      }

      const success = await decrementProductStock(conn, id, qty);
      if (!success) {
        throw AppError.conflict(`کسر موجودی محصول «${product.title}» ناموفق بود`);
      }
    }
  },

  /**
   * برگرداندن موجودی در صورت لغو سفارش
   */
  async restoreItems(conn: PoolConnection, items: InventoryItem[]): Promise<void> {
    if (!items.length) return;

    const merged = new Map<number, number>();
    for (const item of items) {
      if (item.quantity > 0) {
        merged.set(
          item.productId,
          (merged.get(item.productId) ?? 0) + item.quantity
        );
      }
    }

    const sortedIds = Array.from(merged.keys()).sort((a, b) => a - b);
    for (const id of sortedIds) {
      await incrementProductStock(conn, id, merged.get(id)!);
    }
  },
};