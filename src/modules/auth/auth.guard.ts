// src/modules/auth/auth.guard.ts
import { AppError } from '@/core/http/app-error';
import { findUserById } from './auth.repository';
import { getSessionToken, verifySessionToken } from './auth.session';
import type { UserDTO } from './auth.types';

/**
 * اگر کاربر لاگین باشد UserDTO برمی‌گرداند، در غیر این صورت null
 */
export async function getOptionalUser(): Promise<UserDTO | null> {
  const token = getSessionToken();
  if (!token) return null;

  try {
    const payload = verifySessionToken(token);
    const user = await findUserById(payload.userId);
    if (!user || !user.isActive) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<UserDTO> {
  const user = await getOptionalUser();
  if (!user) {
    throw AppError.unauthorized('ابتدا وارد حساب کاربری شوید');
  }
  return user;
}

export async function requireAdmin(): Promise<UserDTO> {
  const user = await requireUser();
  if (user.role !== 'admin') {
    throw new AppError('دسترسی غیرمجاز', 403, 'FORBIDDEN');
  }
  return user;
}