// src/modules/sms/sms.service.ts
import { AppError } from '@/core/http/app-error';
import { logger } from '@/core/logger/logger';
import {
  createOtpChallenge,
  isValidIranMobile,
  normalizePhone,
  verifyOtpChallenge,
} from '@/modules/auth/otp-challenge';
import { melipayamakProvider } from './melipayamak.provider';
import type { SendOtpResult } from './sms.types';

const OTP_TTL_SECONDS = 180;

// محدودیت ساده ارسال مجدد در حافظه (برای جلوگیری از اسپم)
const lastSendAt = new Map<string, number>();
const RESEND_COOLDOWN_MS = 60 * 1000;

export const smsService = {
  async sendOtp(phoneInput: string): Promise<SendOtpResult> {
    const phone = normalizePhone(phoneInput);
    if (!isValidIranMobile(phone)) {
      throw AppError.badRequest('شماره موبایل معتبر نیست');
    }

    const last = lastSendAt.get(phone) ?? 0;
    if (Date.now() - last < RESEND_COOLDOWN_MS) {
      throw new AppError(
        'لطفاً کمی بعد دوباره برای دریافت کد تلاش کنید',
        429,
        'TOO_MANY_REQUESTS'
      );
    }

    const code = Math.floor(10000 + Math.random() * 90000).toString();

    const result = await melipayamakProvider.sendOtp(phone, code);
    if (!result.success) {
      throw new AppError(
        result.errorMessage || 'خطا در ارسال پیامک',
        502,
        'SMS_SEND_FAILED'
      );
    }

    lastSendAt.set(phone, Date.now());

    if (process.env.NODE_ENV !== 'production') {
      logger.info('[DEV OTP]', { phone, code });
    }

    const challenge = createOtpChallenge(phone, code);
    return { challenge, expiresInSeconds: OTP_TTL_SECONDS };
  },

  verifyOtp(phoneInput: string, codeInput: string, challenge: string): string {
    const phone = normalizePhone(phoneInput);
    const code = String(codeInput ?? '').trim();

    if (!isValidIranMobile(phone)) {
      throw AppError.badRequest('شماره موبایل معتبر نیست');
    }
    if (!/^\d{5}$/.test(code)) {
      throw AppError.badRequest('کد تایید باید ۵ رقمی باشد');
    }

    const payload = verifyOtpChallenge(challenge);
    if (payload.phone !== phone) {
      throw AppError.badRequest('شماره موبایل با چالش مطابقت ندارد');
    }
    if (payload.code !== code) {
      throw AppError.badRequest('کد تایید نادرست است');
    }

    return phone;
  },
};