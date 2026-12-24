// src/modules/auth/password.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { hashPassword, validatePasswordStrength, verifyPassword } from '@/core/security/password';
import { findUserByIdInternal, incrementTokenVersion, updatePassword } from './auth.repository';

export const passwordService = {
  async changeOwnPassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await findUserByIdInternal(userId);
    if (!user) throw AppError.notFound('کاربر یافت نشد');
    if (!user.passwordHash) {
      throw AppError.badRequest('این حساب هنوز رمز عبور ندارد؛ ابتدا از طریق بازیابی رمز اقدام کنید');
    }
    const matches = await verifyPassword(currentPassword, user.passwordHash);
    if (!matches) throw AppError.badRequest('رمز عبور فعلی نادرست است');

    const check = validatePasswordStrength(newPassword);
    if (!check.ok) throw AppError.badRequest(check.message || 'رمز عبور جدید نامعتبر است');

    const hash = await hashPassword(newPassword);
    await withTransaction(async (conn) => {
      await updatePassword(userId, hash, conn);
      await incrementTokenVersion(userId, conn);
    });
  },

  async setNewPasswordByPhone(phone: string, newPassword: string): Promise<void> {
    // این تابع در مسیر reset-password استفاده می‌شود (بعد از تایید OTP)
    const check = validatePasswordStrength(newPassword);
    if (!check.ok) throw AppError.badRequest(check.message || 'رمز عبور نامعتبر است');
    const user = await findUserByIdInternal(0).catch(() => null);
    // findUserByPhoneInternal لازم است:
    const { findUserByPhoneInternal } = await import('./auth.repository');
    const u = await findUserByPhoneInternal(phone);
    if (!u) throw AppError.notFound('کاربر یافت نشد');

    const hash = await hashPassword(newPassword);
    await withTransaction(async (conn) => {
      await updatePassword(u.id, hash, conn);
      await incrementTokenVersion(u.id, conn);
    });
  },
};