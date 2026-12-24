// src/modules/auth/auth.guard.ts
import { AppError } from '@/core/http/app-error';
import { hasPermission } from '@/domain/permissions';
import type { PermissionType } from '@/domain/enums';
import { authService } from './auth.service';
import {
  getPanelSessionToken,
  getStoreSessionToken,
} from './auth.session';
import type { UserDTO } from './auth.types';

// ---------- Store (فروشگاه) ----------
export async function getOptionalUser(): Promise<UserDTO | null> {
  const token = getStoreSessionToken();
  if (!token) return null;
  return authService.getUserFromStoreToken(token);
}

export async function requireUser(): Promise<UserDTO> {
  const user = await getOptionalUser();
  if (!user) throw AppError.unauthorized('ابتدا وارد حساب کاربری شوید');
  return user;
}

// ---------- Panel (پنل) ----------
export async function getOptionalPanelUser(): Promise<UserDTO | null> {
  const token = getPanelSessionToken();
  if (!token) return null;
  return authService.getUserFromPanelToken(token);
}

export async function requirePanelUser(): Promise<UserDTO> {
  const user = await getOptionalPanelUser();
  if (!user) throw AppError.unauthorized('ابتدا به پنل وارد شوید');
  return user;
}

export async function requireOwner(): Promise<UserDTO> {
  const user = await requirePanelUser();
  if (user.role !== 'owner') {
    throw new AppError('فقط مدیر اصلی مجاز است', 403, 'FORBIDDEN');
  }
  return user;
}

export async function requireAdmin(): Promise<UserDTO> {
  const user = await requirePanelUser();
  if (user.role !== 'owner' && user.role !== 'admin') {
    throw new AppError('دسترسی غیرمجاز', 403, 'FORBIDDEN');
  }
  return user;
}

export async function requirePermission(permission: PermissionType): Promise<UserDTO> {
  const user = await requirePanelUser();
  // نیاز به permissions_json از کاربر؛ از findUserByIdInternal استفاده می‌کنیم
  const { findUserByIdInternal } = await import('./auth.repository');
  const full = await findUserByIdInternal(user.id);
  if (!full) throw AppError.unauthorized('کاربر یافت نشد');
  if (!hasPermission(full.role, full.permissionsJson, permission)) {
    throw new AppError('دسترسی لازم را ندارید', 403, 'FORBIDDEN');
  }
  return user;
}

export async function requireApprovedSeller(): Promise<{
  user: UserDTO;
  seller: { id: number; userId: number | null; shopName: string; status: string };
}> {
  const user = await requirePanelUser();
  const { findSellerByUserId } = await import('@/modules/seller/seller.repository');
  const seller = await findSellerByUserId(user.id);
  if (!seller || seller.status !== 'approved') {
    // ادمین/مالک هم اجازه دارد به عنوان فروشنده فعالیت کند
    if (user.role === 'owner' || user.role === 'admin') {
      return {
        user,
        seller: { id: 0, userId: user.id, shopName: 'ادمین', status: 'approved' },
      };
    }
    throw new AppError('دسترسی فروشنده تاییدشده لازم است', 403, 'FORBIDDEN');
  }
  return { user, seller };
}