// src/modules/auth/auth.types.ts
import type { RowDataPacket } from 'mysql2/promise';

export type UserRole = 'customer' | 'admin';

export interface UserRow extends RowDataPacket {
  id: number;
  phone: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface UserDTO {
  id: number;
  phone: string;
  fullName: string | null;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface SessionPayload {
  userId: number;
  role: UserRole;
  exp: number;
}

export function toUserDTO(row: UserRow): UserDTO {
  return {
    id: Number(row.id),
    phone: row.phone,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}