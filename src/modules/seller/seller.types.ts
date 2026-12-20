// src/modules/seller/seller.types.ts
import type { RowDataPacket } from 'mysql2/promise';

export type SellerStatus = 'pending' | 'approved' | 'rejected';

export interface SellerRow extends RowDataPacket {
  id: number;
  user_id: number | null;
  shop_name: string;
  status: SellerStatus;
  created_at: string;
  updated_at: string;
}

export interface SellerDTO {
  id: number;
  userId: number | null;
  shopName: string;
  status: SellerStatus;
  createdAt: string;
  updatedAt: string;
}

export function toSellerDTO(row: SellerRow): SellerDTO {
  return {
    id: Number(row.id),
    userId: row.user_id !== null ? Number(row.user_id) : null,
    shopName: row.shop_name,
    status: row.status,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}