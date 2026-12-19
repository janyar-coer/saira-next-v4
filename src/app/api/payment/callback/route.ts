import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const authority = searchParams.get('Authority') || '';
  const status = searchParams.get('Status') || '';
  const appUrl = (process.env.APP_URL || 'https://sairashop.ir').replace(/\/$/, '');

  if (!authority) {
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed`);
  }

  const rows = await query<any[]>('SELECT * FROM orders WHERE authority = ? LIMIT 1', [authority]);
  const order = rows[0];

  if (!order) {
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed`);
  }

  if (status !== 'OK') {
    await query("UPDATE orders SET status = 'FAILED' WHERE id = ?", [order.id]);
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed&order=${order.order_code}`);
  }

  try {
    const verifyRes = await fetch('https://payment.zarinpal.com/pg/v4/payment/verify.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        merchant_id: process.env.ZARINPAL_MERCHANT_ID,
        amount: Number(order.total_amount),
        authority,
      }),
    });

    const verifyData = await verifyRes.json();
    const code = verifyData.data?.code;

    if (code === 100 || code === 101) {
      const refId = String(verifyData.data.ref_id || '');
      await query("UPDATE orders SET status = 'PAID', ref_id = ? WHERE id = ?", [refId, order.id]);

      // ارسال پیامک سفارش موفق با الگوی 602533
      const username = process.env.MELIPAYAMAK_USERNAME;
      const password = process.env.MELIPAYAMAK_PASSWORD;
      const successBodyId = Number(process.env.MELIPAYAMAK_SUCCESS_BODY_ID || 602533);

      if (username && password && code === 100) {
        fetch('https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            password,
            text: `${order.customer_name};${order.order_code}`,
            to: order.customer_phone,
            bodyId: successBodyId,
          }),
        }).catch(() => {});
      }

      return NextResponse.redirect(
        `${appUrl}/payment/result?status=success&order=${order.order_code}&ref=${refId}`
      );
    }

    await query("UPDATE orders SET status = 'FAILED' WHERE id = ?", [order.id]);
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed&order=${order.order_code}`);
  } catch {
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed&order=${order.order_code}`);
  }
}