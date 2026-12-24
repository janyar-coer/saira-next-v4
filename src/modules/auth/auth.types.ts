// src/modules/auth/auth.types.ts
import type { RowDataPacket } from 'mysql2/promise';
import type { UserRoleType, PermissionType } from '@/domain/enums';

export type UserRole = UserRoleType;

export interface UserRow extends RowDataPacket {
  id: number;
  phone: string;
  full_name: string | null;
  email: string | null;
  password_hash: string | null;
  role: UserRole;
  permissions_json: string | null;
  is_active: number;
  token_version: number;
  last_login_at: string | null;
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

export interface UserInternalDTO extends UserDTO {
  passwordHash: string | null;
  permissionsJson: string | null;
  tokenVersion: number;
}

export interface SessionPayload {
  userId: number;
  role: UserRole;
  exp: number;
}

export interface StoreSessionPayload {
  userId: number;
  exp: number;
  scope: 'store';
}

export interface PanelSessionPayload {
  userId: number;
  role: UserRole;
  tokenVersion: number;
  exp: number;
  scope: 'panel';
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

export function toUserInternalDTO(row: UserRow): UserInternalDTO {
  return {
    ...toUserDTO(row),
    passwordHash: row.password_hash ?? null,
    permissionsJson: row.permissions_json ?? null,
    tokenVersion: Number(row.token_version ?? 0),
  };
}