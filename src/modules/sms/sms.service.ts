// src/modules/sms/sms.service.ts
import { AppError } from '@/core/http/app-error';
import { logger } from '@/core/logger/logger';
import { getRequestMeta } from '@/core/security/audit';
import { checkInMemoryRateLimit } from '@/core/security/rate-limit';
import {
  isValidIranMobile,
  normalizePhone,
  storeOtp,
} from '@/modules/auth/otp-challenge';
import { melipayamakProvider } from './melipayamak.provider';
import type { SendOtpResult } from './sms.types';

export const smsService = {
  async sendOtp(phoneInput: string, req?: Request): Promise<SendOtpResult> {
    const phone = normalizePhone(phoneInput);
    if (!isValidIranMobile(phone)) {
      throw AppError.badRequest('شماره موبایل معتبر نیست');
    }

    // محدودیت نرخ ارسال در حافظه: هر شماره در ۶۰ ثانیه، حداکثر ۱ بار
    const rl = checkInMemoryRateLimit(`otp:${phone}`, 1, 60 * 1000);
    if (!rl.allowed) {
      throw new AppError(
        'لطفاً کمی بعد دوباره برای دریافت کد تلاش کنید',
        429,
        'TOO_MANY_REQUESTS'
      );
    }

    // ارسال از طریق کنسول ملی‌پیامک — کد ۵ رقمی در پاسخ برمی‌گردد
    const result = await melipayamakProvider.sendOtp(phone, '');
    if (!result.success || !result.recId) {
      throw new AppError(
        result.errorMessage || 'خطا در ارسال پیامک',
        502,
        'SMS_SEND_FAILED'
      );
    }

    const code = String(result.recId).trim();

    const meta = req ? getRequestMeta(req) : { ip: null, userAgent: null };
    const challenge = await storeOtp({
      phone,
      code,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    if (process.env.NODE_ENV !== 'production') {
      logger.info('[DEV OTP]', { phone, code });
    }

    return { challenge, expiresInSeconds: 180 };
  },
};