// src/domain/inventory.ts
import type { InventoryEntryTypeType, ReservationStatusType } from './enums';

export const DEFAULT_RESERVATION_EXPIRY_MINUTES = 20;

export interface SkuStock {
  stockQuantity: number;
  reservedQuantity: number;
}

/** موجودی قابل فروش = موجودی واقعی - رزروشده */
export function availableStock(s: SkuStock): number {
  return Math.max(0, Number(s.stockQuantity) - Number(s.reservedQuantity));
}

/** محاسبه‌ی زمان انقضای رزرو */
export function reservationExpiresAt(minutes?: number): Date {
  const m =
    minutes && Number.isFinite(minutes) && minutes > 0
      ? Math.min(minutes, 24 * 60) // حداکثر ۲۴ ساعت
      : DEFAULT_RESERVATION_EXPIRY_MINUTES;
  return new Date(Date.now() + m * 60_000);
}

export interface LedgerEntryInput {
  skuId: number;
  productId: number;
  orderId?: number | null;
  orderItemId?: number | null;
  entryType: InventoryEntryTypeType;
  quantity: number;
  stockQuantityAfter: number;
  reservedQuantityAfter: number;
  reason?: string | null;
  actorUserId?: number | null;
  metadata?: Record<string, unknown>;
}

export interface ReservationTransition {
  from: ReservationStatusType;
  to: ReservationStatusType;
}   