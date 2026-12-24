// src/modules/auth/auth.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { verifyPassword } from '@/core/security/password';
import { normalizePhone, verifyOtp } from './otp-challenge';
import {
  createUserByPhone,
  findUserByPhoneInternal,
  findUserById,
  findUserByIdInternal,
  updateLastLogin,
} from './auth.repository';
import {
  createPanelSessionToken,
  createStoreSessionToken,
  verifyPanelSessionToken,
  verifyStoreSessionToken,
} from './auth.session';
import type { UserDTO, UserRole } from './auth.types';

const PANEL_ROLES: UserRole[] = ['owner', 'admin', 'operator', 'seller'];

export const authService = {
  /** تایید OTP و ورود فروشگاه (فقط کوکی فروشگاه ست می‌شود) */
  async verifyOtpAndLoginStore(input: {
    phone: string;
    code: string;
    challenge: string;
  }): Promise<{ user: UserDTO; token: string }> {
    const { phone } = await verifyOtp({
      phone: input.phone,
      code: input.code,
      challenge: input.challenge,
    });

    const user = await withTransaction(async (conn) => {
      let found = await findUserByPhoneInternal(phone, conn);
      if (!found) {
        const id = await createUserByPhone(conn, phone, 'customer');
        found = await findUserByIdInternal(id, conn);
      }
      if (!found) throw AppError.internal('خطا در ایجاد کاربر');
      if (!found.isActive) throw AppError.unauthorized('حساب کاربری غیرفعال است');
      return found;
    });

    await updateLastLogin(user.id);
    const token = createStoreSessionToken(user.id);
    return { user, token };
  },

  /** ورود پنل با رمز عبور */
  async loginPanelWithPassword(phoneInput: string, password: string): Promise<{ user: UserDTO; token: string }> {
    const phone = normalizePhone(phoneInput);
    const user = await findUserByPhoneInternal(phone);
    if (!user || !user.passwordHash) {
      throw AppError.unauthorized('شماره موبایل یا رمز عبور نادرست است');
    }
    if (!user.isActive) throw AppError.unauthorized('حساب کاربری غیرفعال است');
    if (!PANEL_ROLES.includes(user.role)) {
      throw AppError.unauthorized('این حساب دسترسی به پنل ندارد');
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) throw AppError.unauthorized('شماره موبایل یا رمز عبور نادرست است');

    await updateLastLogin(user.id);
    const token = createPanelSessionToken(user.id, user.role, user.tokenVersion);
    return { user, token };
  },

  /** ورود پنل با OTP (برای کاربران دارای نقش پنل) */
  async loginPanelWithOtp(input: { phone: string; code: string; challenge: string }): Promise<{ user: UserDTO; token: string }> {
    const { phone } = await verifyOtp({
      phone: input.phone,
      code: input.code,
      challenge: input.challenge,
    });
    const user = await findUserByPhoneInternal(phone);
    if (!user) throw AppError.unauthorized('کاربر یافت نشد');
    if (!user.isActive) throw AppError.unauthorized('حساب کاربری غیرفعال است');
    if (!PANEL_ROLES.includes(user.role)) {
      throw AppError.unauthorized('این حساب دسترسی به پنل ندارد');
    }

    await updateLastLogin(user.id);
    const token = createPanelSessionToken(user.id, user.role, user.tokenVersion);
    return { user, token };
  },

  /** کاربر فعلی فروشگاه از روی کوکی فروشگاه */
  async getUserFromStoreToken(token: string): Promise<UserDTO | null> {
    try {
      const payload = verifyStoreSessionToken(token);
      const user = await findUserById(payload.userId);
      if (!user || !user.isActive) return null;
      return user;
    } catch {
      return null;
    }
  },

  /** کاربر فعلی پنل از روی کوکی پنل (با چک token_version) */
  async getUserFromPanelToken(token: string): Promise<UserDTO | null> {
    try {
      const payload = verifyPanelSessionToken(token);
      const user = await findUserByIdInternal(payload.userId);
      if (!user || !user.isActive) return null;
      if (user.tokenVersion !== payload.tokenVersion) return null;
      return user;
    } catch {
      return null;
    }
  },
};