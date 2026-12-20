// src/modules/sms/melipayamak.provider.ts
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';
import { logger } from '@/core/logger/logger';
import type { MelipayamakSendResult } from './sms.types';

const TIMEOUT_MS = 10_000;

export const melipayamakProvider = {
  async sendOtp(phone: string, code: string): Promise<MelipayamakSendResult> {
    const env = getEnv();
    const apiKey = env.MELIPAYAMAK_API_KEY.trim();
    const bodyId = Number(env.MELIPAYAMAK_OTP_BODY_ID);

    if (!apiKey || !Number.isFinite(bodyId) || bodyId <= 0) {
      logger.error('Melipayamak config missing', {
        hasApiKey: Boolean(apiKey),
        bodyId,
      });
      throw new AppError(
        'تنظیمات سامانه پیامک ناقص است',
        500,
        'SMS_CONFIG_ERROR'
      );
    }

    const endpoint = `https://console.melipayamak.com/api/send/shared/${encodeURIComponent(
      apiKey
    )}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          bodyId,
          to: phone,
          args: [code],
        }),
        signal: controller.signal,
        cache: 'no-store',
      });

      const rawText = await res.text();
      let parsed: any = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText };
      }

      const recId = parsed?.recId ?? null;
      const statusStr = String(parsed?.status ?? '').toLowerCase();

      const isSuccess =
        res.ok &&
        ((recId !== null && Number(recId) > 0) ||
          statusStr === 'ok' ||
          parsed?.status === 1);

      if (!isSuccess) {
        const errorMessage =
          typeof parsed?.status === 'string'
            ? parsed.status
            : typeof parsed?.message === 'string'
              ? parsed.message
              : `خطا در ارسال پیامک (HTTP ${res.status})`;

        logger.error('Melipayamak send failed', {
          httpStatus: res.status,
          bodyId,
          response: parsed,
        });

        return {
          success: false,
          httpStatus: res.status,
          rawResponse: parsed,
          recId,
          errorMessage,
        };
      }

      logger.info('Melipayamak OTP sent', {
        bodyId,
        recId: recId !== null ? String(recId) : null,
        httpStatus: res.status,
      });

      return {
        success: true,
        httpStatus: res.status,
        rawResponse: parsed,
        recId,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;

      logger.error('Melipayamak network error', {
        message: err instanceof Error ? err.message : String(err),
      });

      throw new AppError(
        'ارتباط با سامانه پیامک برقرار نشد',
        502,
        'SMS_GATEWAY_UNAVAILABLE'
      );
    } finally {
      clearTimeout(timer);
    }
  },
};