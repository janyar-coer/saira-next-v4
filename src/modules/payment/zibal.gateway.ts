// src/modules/payment/zibal.gateway.ts
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';
import { logger } from '@/core/logger/logger';
import type {
  ZibalRequestResponse,
  ZibalVerifyResponse,
} from './payment.types';

const ZIBAL_BASE = 'https://gateway.zibal.ir';
const TIMEOUT_MS = 10_000;

async function fetchJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: 'no-store',
    });

    const text = await res.text();
    let data: unknown = null;

    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }

    if (!res.ok || !data) {
      logger.error('Zibal HTTP error', {
        status: res.status,
        body: text.slice(0, 500),
      });
      throw new AppError('ارتباط با درگاه پرداخت برقرار نشد', 502, 'GATEWAY_UNAVAILABLE');
    }

    return data as T;
  } catch (err) {
    if (err instanceof AppError) throw err;

    logger.error('Zibal network error', {
      message: err instanceof Error ? err.message : String(err),
    });
    throw new AppError('ارتباط با درگاه پرداخت برقرار نشد', 502, 'GATEWAY_UNAVAILABLE');
  } finally {
    clearTimeout(timer);
  }
}

export const zibalGateway = {
  async request(params: {
    amountRial: number;
    callbackUrl: string;
    orderId: string;
    mobile?: string;
    description?: string;
  }): Promise<{ trackId: string }> {
    const env = getEnv();

    const data = await fetchJson<ZibalRequestResponse>(
      `${ZIBAL_BASE}/v1/request`,
      {
        merchant: env.ZIBAL_MERCHANT,
        amount: params.amountRial,
        callbackUrl: params.callbackUrl,
        orderId: params.orderId,
        ...(params.mobile ? { mobile: params.mobile } : {}),
        ...(params.description ? { description: params.description } : {}),
      }
    );

    if (data.result !== 100 || !data.trackId) {
      logger.error('Zibal request rejected', {
        result: data.result,
        message: data.message,
      });
      throw new AppError('ایجاد تراکنش پرداخت ناموفق بود', 502, 'GATEWAY_ERROR');
    }

    return { trackId: String(data.trackId) };
  },

  async verify(trackId: string): Promise<ZibalVerifyResponse> {
    const env = getEnv();

    return fetchJson<ZibalVerifyResponse>(`${ZIBAL_BASE}/v1/verify`, {
      merchant: env.ZIBAL_MERCHANT,
      trackId,
    });
  },
};