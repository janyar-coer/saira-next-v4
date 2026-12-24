// src/modules/inventory/sku.types.ts
import type { RowDataPacket } from 'mysql2/promise';

export interface SkuRow extends RowDataPacket {
  id: number;
  product_id: number;
  size: string;
  color: string;
  sku_code: string | null;
  price_override: number | string | null;
  stock_quantity: number;
  reserved_quantity: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface SkuDTO {
  id: number;
  productId: number;
  size: string;
  color: string;
  skuCode: string | null;
  priceOverride: number | null;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toSkuDTO(row: SkuRow): SkuDTO {
  const stock = Number(row.stock_quantity || 0);
  const reserved = Number(row.reserved_quantity || 0);
  return {
    id: Number(row.id),
    productId: Number(row.product_id),
    size: row.size || '',
    color: row.color || '',
    skuCode: row.sku_code,
    priceOverride:
      row.price_override !== null && row.price_override !== undefined
        ? Number(row.price_override)
        : null,
    stockQuantity: stock,
    reservedQuantity: reserved,
    availableQuantity: Math.max(0, stock - reserved),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}