// src/modules/sms/melipayamak.provider.ts
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';
import { logger } from '@/core/logger/logger';
import type { MelipayamakSendResult } from './sms.types';

const TIMEOUT_MS = 10_000;

export const melipayamakProvider = {
  async sendOtp(phone: string, code: string): Promise<MelipayamakSendResult> {
    const env = getEnv();
    const token = env.MELIPAYAMAK_CONSOLE_TOKEN.trim();
    const withId = env.MELIPAYAMAK_OTP_WITH;

    if (!token) {
      logger.error('Melipayamak console token missing');
      throw new AppError('تنظیمات سامانه پیامک ناقص است', 500, 'SMS_CONFIG_ERROR');
    }

    const endpoint = `https://console.melipayamak.com/api/send/otp/${encodeURIComponent(token)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const body: Record<string, unknown> = { to: phone };
      if (withId) body.with = withId;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: 'no-store',
      });

      const rawText = await res.text();
      let parsed: any = null;
      try { parsed = JSON.parse(rawText); } catch { parsed = { raw: rawText }; }

      const status = parsed?.status;
      const recCode = parsed?.code;

      // موفقیت وقتی status صفر/خالی نباشد و code وجود داشته باشد
      const isSuccess = res.ok && Boolean(recCode) && status !== 'خطا';

      if (!isSuccess) {
        const errorMessage =
          typeof status === 'string' && status
            ? status
            : `خطا در ارسال پیامک (HTTP ${res.status})`;

        logger.error('Melipayamak OTP failed', {
          httpStatus: res.status,
          response: parsed,
          phone: phone.replace(/^(\d{4})\d{5}(\d{2})$/, '$1*****$2'), // ماسک شماره
        });

        return {
          success: false,
          httpStatus: res.status,
          rawResponse: parsed,
          recId: recCode ? String(recCode) : null,
          errorMessage,
        };
      }

      logger.info('Melipayamak OTP sent', { recId: String(recCode) });
      return {
        success: true,
        httpStatus: res.status,
        rawResponse: parsed,
        recId: String(recCode),
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error('Melipayamak network error', {
        message: err instanceof Error ? err.message : String(err),
      });
      throw new AppError('ارتباط با سامانه پیامک برقرار نشد', 502, 'SMS_GATEWAY_UNAVAILABLE');
    } finally {
      clearTimeout(timer);
    }
  },
};