import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { normalizePhone } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const customerName = String(body.customerName || '').trim();
    const customerPhone = normalizePhone(body.customerPhone || '');
    const customerAddress = String(body.customerAddress || '').trim();
    const postalCode = String(body.postalCode || body.customerPostalCode || '0000000000').trim() || '0000000000';
    const shippingMethod = String(body.shippingMethod || 'پست پیشتاز').trim();
    const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'online';
    const subtotal = Math.max(0, Number(body.subtotal || 0));
    const discountAmount = Math.max(0, Number(body.discountAmount || 0));
    const shippingCost = Math.max(0, Number(body.shippingCost || 0));
    const totalAmount = Math.max(
      0,
      Number(body.totalAmount || subtotal - discountAmount + shippingCost)
    );
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !/^09\d{9}$/.test(customerPhone) || !customerAddress) {
      return NextResponse.json(
        { ok: false, error: 'نام، شماره موبایل معتبر و نشانی تحویل الزامی است' },
        { status: 400 }
      );
    }

    const orderCode = `SAIRA-${Date.now().toString().slice(-6)}`;
    const pool = getPool();

    const [insertRes]: any = await pool.query(
      `INSERT INTO \`orders\`
        (\`order_code\`, \`customer_name\`, \`customer_phone\`, \`customer_address\`,
         \`postal_code\`, \`items\`, \`total_amount\`, \`status\`, \`shipping_method\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderCode,
        customerName,
        customerPhone,
        customerAddress,
        postalCode,
        JSON.stringify(items),
        totalAmount,
        'PENDING',
        shippingMethod,
      ]
    );

    const orderId = Number(insertRes.insertId);

    if (paymentMethod === 'cod') {
      return NextResponse.json({
        ok: true,
        orderId,
        orderCode,
        paymentMethod: 'cod',
      });
    }

    const merchant = (process.env.ZIBAL_MERCHANT || 'zibal').trim();
    const origin =
      (
        process.env.APP_URL ||
        process.env.APP_ORIGIN ||
        process.env.NEXT_PUBLIC_SITE_URL ||
        'https://sairashop.ir'
      ).replace(/\/$/, '');

    const callbackUrl = `${origin}/api/payment/verify?orderId=${orderId}&orderCode=${encodeURIComponent(
      orderCode
    )}`;

    // تبدیل مبلغ از تومان به ریال برای زیبال
    const amountInRial = Math.round(totalAmount * 10);

    const zibalRes = await fetch('https://gateway.zibal.ir/v1/request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        merchant,
        amount: amountInRial,
        callbackUrl,
        description: `سفارش سایرا شاپ ${orderCode}`,
        orderId: orderCode,
        mobile: customerPhone,
      }),
    });

    const zibalData = await zibalRes.json();

    if (!zibalData || Number(zibalData.result) !== 100 || !zibalData.trackId) {
      await pool
        .query("UPDATE `orders` SET `status` = 'FAILED' WHERE `id` = ?", [orderId])
        .catch(() => {});

      return NextResponse.json(
        {
          ok: false,
          error: zibalData?.message || 'خطا در ایجاد تراکنش درگاه زیبال',
        },
        { status: 502 }
      );
    }

    const trackId = String(zibalData.trackId);
    await pool
      .query('UPDATE `orders` SET `track_id` = ? WHERE `id` = ?', [trackId, orderId])
      .catch(() => {});

    const payUrl = `https://gateway.zibal.ir/start/${trackId}`;

    return NextResponse.json({
      ok: true,
      orderId,
      orderCode,
      trackId,
      url: payUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'خطای داخلی در ثبت سفارش و اتصال به زیبال' },
      { status: 500 }
    );
  }
}