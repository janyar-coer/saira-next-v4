// src/domain/permissions.ts
import { Permission, UserRole, type PermissionType } from './enums';

export const ALL_PERMISSIONS: PermissionType[] = Object.values(Permission);

export const ROLE_DEFAULT_PERMISSIONS: Record<string, PermissionType[]> = {
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS, // قابل محدود کردن با permissions_json
  operator: [
    Permission.ORDERS_VIEW,
    Permission.ORDERS_MANAGE,
    Permission.PRODUCTS_VIEW,
    Permission.MAGAZINE_VIEW,
  ],
  seller: [
    Permission.PRODUCTS_VIEW,
    Permission.PRODUCTS_MANAGE,
    Permission.ORDERS_VIEW,
  ],
  customer: [],
};

function parseList(input: string | string[] | null | undefined): PermissionType[] {
  if (!input) return [];
  if (Array.isArray(input)) return input as PermissionType[];
  try {
    const parsed = JSON.parse(input);
    return Array.isArray(parsed) ? (parsed as PermissionType[]) : [];
  } catch {
    return [];
  }
}

export function getEffectivePermissions(
  role: string,
  permissionsJson: string | string[] | null | undefined
): PermissionType[] {
  if (role === UserRole.OWNER) return ALL_PERMISSIONS;

  if (role === UserRole.ADMIN || role === UserRole.OPERATOR) {
    const explicit = parseList(permissionsJson);
    if (explicit.length > 0) return explicit;
    return ROLE_DEFAULT_PERMISSIONS[role] ?? [];
  }

  if (role === UserRole.SELLER) return ROLE_DEFAULT_PERMISSIONS.seller ?? [];
  return [];
}

export function hasPermission(
  role: string,
  permissionsJson: string | string[] | null | undefined,
  permission: PermissionType
): boolean {
  return getEffectivePermissions(role, permissionsJson).includes(permission);
}