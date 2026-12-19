import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const trackId = String(searchParams.get('trackId') || '').trim();
  const successParam = searchParams.get('success');
  const orderId = Number(searchParams.get('orderId') || 0);
  const orderCode = String(searchParams.get('orderCode') || '').trim();

  const origin = (
    process.env.APP_ORIGIN ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://sairashop.ir'
  ).replace(/\/$/, '');

  try {
    const pool = getPool();

    if (!trackId || successParam === '0') {
      if (orderId) {
        await pool
          .query("UPDATE `orders` SET `status` = 'failed' WHERE `id` = ?", [orderId])
          .catch(() => {});
      }
      return NextResponse.redirect(
        `${origin}/?payment=failed&orderCode=${encodeURIComponent(orderCode)}`
      );
    }

    const merchant = (process.env.ZIBAL_MERCHANT || 'zibal').trim();
    const verifyRes = await fetch('https://gateway.zibal.ir/v1/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        merchant,
        trackId: Number(trackId),
      }),
    });

    const verifyData = await verifyRes.json();
    const isSuccess = Number(verifyData?.result) === 100;

    if (orderId) {
      await pool
        .query(
          'UPDATE `orders` SET `status` = ?, `ref_id` = ? WHERE `id` = ?',
          [
            isSuccess ? 'paid' : 'failed',
            String(verifyData?.refNumber || trackId),
            orderId,
          ]
        )
        .catch(() => {});
    }

    const targetUrl = isSuccess
      ? `${origin}/?payment=success&orderCode=${encodeURIComponent(orderCode)}&refId=${encodeURIComponent(
          String(verifyData?.refNumber || trackId)
        )}`
      : `${origin}/?payment=failed&orderCode=${encodeURIComponent(orderCode)}`;

    return NextResponse.redirect(targetUrl);
  } catch {
    return NextResponse.redirect(
      `${origin}/?payment=failed&orderCode=${encodeURIComponent(orderCode)}`
    );
  }
}