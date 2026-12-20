// src/modules/product/product.types.ts
import type { RowDataPacket } from 'mysql2';

export interface ProductRow extends RowDataPacket {
  id: number;
  seller_id: number | null;
  title: string;
  slug: string;
  description: string | null;
  price: number | string;
  stock: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ProductDTO {
  id: number;
  sellerId: number | null;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toProductDTO(row: ProductRow): ProductDTO {
  return {
    id: Number(row.id),
    sellerId: row.seller_id !== null ? Number(row.seller_id) : null,
    title: row.title,
    slug: row.slug,
    description: row.description,
    price: Number(row.price),
    stock: Number(row.stock),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}