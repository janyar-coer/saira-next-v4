import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { normalizePhone } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { customerName, customerPhone, customerAddress, postalCode, items, totalAmount } = body;

    const cleanPhone = normalizePhone(customerPhone || '');
    if (!customerName || !/^09\d{9}$/.test(cleanPhone) || !items?.length || totalAmount < 1000) {
      return NextResponse.json({ ok: false, error: 'اطلاعات سفارش ناقص است' }, { status: 400 });
    }

    const orderCode = `SR-${Date.now().toString().slice(-6)}`;
    const appUrl = (process.env.APP_URL || 'https://sairashop.ir').replace(/\/$/, '');
    const merchantId = process.env.ZARINPAL_MERCHANT_ID;

    await query(
      `INSERT INTO orders (order_code, customer_name, customer_phone, customer_address, postal_code, items, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [orderCode, customerName, cleanPhone, customerAddress, postalCode || '', JSON.stringify(items), Number(totalAmount)]
    );

    const zpRes = await fetch('https://payment.zarinpal.com/pg/v4/payment/request.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        merchant_id: merchantId,
        amount: Number(totalAmount),
        currency: 'IRT',
        callback_url: `${appUrl}/api/payment/callback`,
        description: `سفارش ${orderCode} از فروشگاه سایرا شاپ`,
        metadata: { mobile: cleanPhone, order_id: orderCode },
      }),
    });

    const zpData = await zpRes.json();
    if (zpData.data?.code === 100 && zpData.data?.authority) {
      const authority = zpData.data.authority;
      await query('UPDATE orders SET authority = ? WHERE order_code = ?', [authority, orderCode]);
      return NextResponse.json({
        ok: true,
        paymentUrl: `https://payment.zarinpal.com/pg/StartPay/${authority}`,
      });
    }

    return NextResponse.json({ ok: false, error: 'خطا در اتصال به درگاه زرین‌پال' }, { status: 502 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}