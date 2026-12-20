// src/app/api/payment/verify/route.ts
import { NextResponse } from 'next/server';
import { getEnv } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import { paymentService } from '@/modules/payment/payment.service';

function redirectToResult(status: 'success' | 'failed', orderCode?: string) {
  const base = getEnv().APP_URL.replace(/\/+$/, '');
  const url = new URL(`${base}/payment/result`);
  url.searchParams.set('status', status);
  if (orderCode) url.searchParams.set('orderCode', orderCode);
  return NextResponse.redirect(url, 302);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const trackId = searchParams.get('trackId');
  const orderCode = searchParams.get('orderId');

  try {
    const result = await paymentService.verifyCallback({
      orderCode,
      trackId,
    });

    return redirectToResult(result.status, result.orderCode);
  } catch (err) {
    logger.error('Payment verify route error', {
      message: err instanceof Error ? err.message : String(err),
      orderCode,
      trackId,
    });

    return redirectToResult('failed', orderCode ?? undefined);
  }
}