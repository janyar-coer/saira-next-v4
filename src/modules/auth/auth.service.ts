// src/modules/auth/auth.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { smsService } from '@/modules/sms/sms.service';
import {
  createUserByPhone,
  findUserById,
  findUserByPhone,
} from './auth.repository';
import {
  createSessionToken,
  verifySessionToken,
} from './auth.session';
import type { UserDTO } from './auth.types';

export const authService = {
  /**
   * تایید OTP و ورود/ثبت‌نام کاربر + صدور توکن سشن
   */
  async verifyOtpAndLogin(input: {
    phone: string;
    code: string;
    challenge: string;
  }): Promise<{ user: UserDTO; token: string }> {
    const normalizedPhone = smsService.verifyOtp(
      input.phone,
      input.code,
      input.challenge
    );

    const user = await withTransaction(async (conn) => {
      let found = await findUserByPhone(normalizedPhone, conn);
      if (!found) {
        const id = await createUserByPhone(conn, normalizedPhone);
        found = await findUserById(id, conn);
      }
      if (!found) throw AppError.internal('خطا در ایجاد کاربر');
      if (!found.isActive) {
        throw AppError.unauthorized('حساب کاربری غیرفعال است');
      }
      return found;
    });

    const token = createSessionToken(user.id, user.role);
    return { user, token };
  },

  async getUserFromToken(token: string): Promise<UserDTO | null> {
    try {
      const payload = verifySessionToken(token);
      const user = await findUserById(payload.userId);
      if (!user || !user.isActive) return null;
      return user;
    } catch {
      return null;
    }
  },
};