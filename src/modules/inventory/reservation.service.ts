// src/modules/inventory/reservation.service.ts
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { AppError } from '@/core/http/app-error';
import { InventoryEntryType } from '@/domain/enums';
import {
  findSkuByCombo,
  insertLedgerEntry,
  lockSkusByIds,
  updateReservedQuantity,
  updateStockAndReserved,
} from './sku.repository';
import type { SkuDTO } from './sku.types';
import type { ReserveItemInput, ReservedItem } from './reservation.types';

interface OrderItemWithSku {
  id: number;
  product_id: number;
  sku_id: number;
  quantity: number;
}

async function getOrderItemsWithSku(
  conn: PoolConnection,
  orderId: number
): Promise<OrderItemWithSku[]> {
  const [rows] = await conn.execute<RowDataPacket[]>(
    `SELECT id, product_id, sku_id, quantity
     FROM order_items
     WHERE order_id = ? AND sku_id IS NOT NULL
     ORDER BY id ASC`,
    [orderId]
  );
  return rows.map((r: any) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    sku_id: Number(r.sku_id),
    quantity: Number(r.quantity),
  }));
}

export const reservationService = {
  async reserveOrderItems(
    conn: PoolConnection,
    orderId: number,
    items: ReserveItemInput[]
  ): Promise<ReservedItem[]> {
    if (!items.length) return [];

    const resolved: Array<{ item: ReserveItemInput; sku: SkuDTO }> = [];
    for (const item of items) {
      const size = (item.size || '').trim();
      const color = (item.color || '').trim();
      const sku = await findSkuByCombo(conn, item.productId, size, color);
      if (!sku) {
        throw AppError.conflict(
          `تنوع انتخاب‌شده برای «${item.productTitle}»` +
            (size ? ` (سایز ${size})` : '') +
            (color ? ` (رنگ ${color})` : '') +
            ' موجود نیست'
        );
      }
      resolved.push({ item: { ...item, size, color }, sku });
    }

    const qtyBySku = new Map<number, number>();
    for (const { sku, item } of resolved) {
      qtyBySku.set(sku.id, (qtyBySku.get(sku.id) || 0) + item.quantity);
    }

    const skuIds = Array.from(qtyBySku.keys()).sort((a, b) => a - b);
    const lockedSkus = await lockSkusByIds(conn, skuIds);
    if (lockedSkus.length !== skuIds.length) {
      throw AppError.internal('خطا در قفل‌گذاری SKUها');
    }
    const skuMap = new Map(lockedSkus.map((s) => [s.id, s]));

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId)!;
      if (sku.availableQuantity < qty) {
        const first = resolved.find((r) => r.sku.id === skuId)?.item;
        throw AppError.conflict(
          `موجودی کافی برای «${first?.productTitle || ''}»` +
            ` (سایز ${sku.size || '-'} · رنگ ${sku.color || '-'})` +
            ` وجود ندارد — قابل فروش: ${sku.availableQuantity}، درخواست: ${qty}`
        );
      }
    }

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId)!;
      const newReserved = sku.reservedQuantity + qty;
      const ok = await updateReservedQuantity(conn, skuId, newReserved);
      if (!ok) throw AppError.internal('خطا در رزرو موجودی');

      await insertLedgerEntry(conn, {
        skuId,
        productId: sku.productId,
        orderId,
        entryType: InventoryEntryType.RESERVE,
        quantity: qty,
        stockQuantityAfter: sku.stockQuantity,
        reservedQuantityAfter: newReserved,
        reason: 'order_reserve',
      });
    }

    return resolved.map(({ item, sku }) => ({ ...item, skuId: sku.id }));
  },

  async convertReservation(
    conn: PoolConnection,
    orderId: number
  ): Promise<void> {
    const items = await getOrderItemsWithSku(conn, orderId);
    if (!items.length) return;

    const qtyBySku = new Map<number, number>();
    const itemBySku = new Map<number, number>();
    for (const it of items) {
      qtyBySku.set(it.sku_id, (qtyBySku.get(it.sku_id) || 0) + it.quantity);
      itemBySku.set(it.sku_id, it.id);
    }

    const skuIds = Array.from(qtyBySku.keys()).sort((a, b) => a - b);
    const lockedSkus = await lockSkusByIds(conn, skuIds);
    const skuMap = new Map(lockedSkus.map((s) => [s.id, s]));

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId);
      if (!sku) throw AppError.internal('SKU یافت نشد');
      if (sku.reservedQuantity < qty) {
        throw AppError.internal(
          `رزرو کافی برای SKU ${skuId} وجود ندارد (رزرو: ${sku.reservedQuantity}، نیاز: ${qty})`
        );
      }
      if (sku.stockQuantity < qty) {
        throw AppError.internal(
          `موجودی کافی برای SKU ${skuId} وجود ندارد (موجودی: ${sku.stockQuantity}، نیاز: ${qty})`
        );
      }

      const newStock = sku.stockQuantity - qty;
      const newReserved = sku.reservedQuantity - qty;
      const ok = await updateStockAndReserved(conn, skuId, newStock, newReserved);
      if (!ok) throw AppError.internal('خطا در تایید موجودی');

      await insertLedgerEntry(conn, {
        skuId,
        productId: sku.productId,
        orderId,
        orderItemId: itemBySku.get(skuId) ?? null,
        entryType: InventoryEntryType.CONVERT,
        quantity: qty,
        stockQuantityAfter: newStock,
        reservedQuantityAfter: newReserved,
        reason: 'payment_success',
      });
    }
  },

  async releaseReservation(
    conn: PoolConnection,
    orderId: number,
    reason: string
  ): Promise<void> {
    const items = await getOrderItemsWithSku(conn, orderId);
    if (!items.length) return;

    const qtyBySku = new Map<number, number>();
    const itemBySku = new Map<number, number>();
    for (const it of items) {
      qtyBySku.set(it.sku_id, (qtyBySku.get(it.sku_id) || 0) + it.quantity);
      itemBySku.set(it.sku_id, it.id);
    }

    const skuIds = Array.from(qtyBySku.keys()).sort((a, b) => a - b);
    const lockedSkus = await lockSkusByIds(conn, skuIds);
    const skuMap = new Map(lockedSkus.map((s) => [s.id, s]));

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId);
      if (!sku) continue;
      const releaseQty = Math.min(qty, sku.reservedQuantity);
      if (releaseQty <= 0) continue;

      const newReserved = sku.reservedQuantity - releaseQty;
      const ok = await updateReservedQuantity(conn, skuId, newReserved);
      if (!ok) continue;

      await insertLedgerEntry(conn, {
        skuId,
        productId: sku.productId,
        orderId,
        orderItemId: itemBySku.get(skuId) ?? null,
        entryType: InventoryEntryType.RELEASE,
        quantity: releaseQty,
        stockQuantityAfter: sku.stockQuantity,
        reservedQuantityAfter: newReserved,
        reason,
      });
    }
  },

  async tryRebookAndConvert(
    conn: PoolConnection,
    orderId: number
  ): Promise<boolean> {
    const items = await getOrderItemsWithSku(conn, orderId);
    if (!items.length) return true;

    const qtyBySku = new Map<number, number>();
    const itemBySku = new Map<number, number>();
    for (const it of items) {
      qtyBySku.set(it.sku_id, (qtyBySku.get(it.sku_id) || 0) + it.quantity);
      itemBySku.set(it.sku_id, it.id);
    }

    const skuIds = Array.from(qtyBySku.keys()).sort((a, b) => a - b);
    const lockedSkus = await lockSkusByIds(conn, skuIds);
    const skuMap = new Map(lockedSkus.map((s) => [s.id, s]));

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId);
      if (!sku) return false;
      if (sku.availableQuantity < qty) return false;
    }

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId)!;
      const newStock = sku.stockQuantity - qty;
      const ok = await updateStockAndReserved(
        conn,
        skuId,
        newStock,
        sku.reservedQuantity
      );
      if (!ok) throw AppError.internal('خطا در فروش مستقیم');

      await insertLedgerEntry(conn, {
        skuId,
        productId: sku.productId,
        orderId,
        orderItemId: itemBySku.get(skuId) ?? null,
        entryType: InventoryEntryType.CONVERT,
        quantity: qty,
        stockQuantityAfter: newStock,
        reservedQuantityAfter: sku.reservedQuantity,
        reason: 'rebook_after_expiry',
      });
    }

    return true;
  },

  async restoreConvertedStock(
    conn: PoolConnection,
    orderId: number,
    reason = 'cancel_after_paid'
  ): Promise<void> {
    const items = await getOrderItemsWithSku(conn, orderId);
    if (!items.length) return;

    const qtyBySku = new Map<number, number>();
    const itemBySku = new Map<number, number>();
    for (const it of items) {
      qtyBySku.set(it.sku_id, (qtyBySku.get(it.sku_id) || 0) + it.quantity);
      itemBySku.set(it.sku_id, it.id);
    }

    const skuIds = Array.from(qtyBySku.keys()).sort((a, b) => a - b);
    const lockedSkus = await lockSkusByIds(conn, skuIds);
    const skuMap = new Map(lockedSkus.map((s) => [s.id, s]));

    for (const [skuId, qty] of Array.from(qtyBySku.entries())) {
      const sku = skuMap.get(skuId);
      if (!sku) continue;

      const newStock = sku.stockQuantity + qty;
      const ok = await updateStockAndReserved(
        conn,
        skuId,
        newStock,
        sku.reservedQuantity
      );
      if (!ok) continue;

      await insertLedgerEntry(conn, {
        skuId,
        productId: sku.productId,
        orderId,
        orderItemId: itemBySku.get(skuId) ?? null,
        entryType: InventoryEntryType.RESTOCK,
        quantity: qty,
        stockQuantityAfter: newStock,
        reservedQuantityAfter: sku.reservedQuantity,
        reason,
      });
    }
  },
};