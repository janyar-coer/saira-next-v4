import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { normalizePhone, verifyToken } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const payload = token ? verifyToken(token) : null;

    const { searchParams } = new URL(req.url);
    const queryPhone = normalizePhone(searchParams.get('phone') || '');
    const phone = payload?.phone ? normalizePhone(String(payload.phone)) : queryPhone;

    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json({ ok: false, error: 'شماره موبایل معتبر نیست' }, { status: 401 });
    }

    const pool = getPool();
    const [rows]: any = await pool.query(
      'SELECT * FROM `orders` WHERE `customer_phone` = ? ORDER BY `id` DESC LIMIT 50',
      [phone]
    );

    const orders = (rows || []).map((r: any) => {
      let parsedItems = [];
      try {
        parsedItems = typeof r.items === 'string' ? JSON.parse(r.items) : r.items || [];
      } catch {
        parsedItems = [];
      }

      const statusRaw = String(r.status || 'pending');
      let statusLabel = 'در انتظار پردازش';
      let stage = 1;

      if (statusRaw === 'paid' || statusRaw === 'processing') {
        statusLabel = 'در حال آماده‌سازی';
        stage = 2;
      } else if (statusRaw === 'shipped') {
        statusLabel = 'ارسال شده';
        stage = 3;
      } else if (statusRaw === 'delivered' || statusRaw === 'completed') {
        statusLabel = 'تکمیل شده';
        stage = 4;
      } else if (statusRaw === 'cancelled' || statusRaw === 'failed') {
        statusLabel = 'لغو / ناموفق';
        stage = 1;
      }

      return {
        code: r.order_code || `SAIRA-${r.id}`,
        date: r.created_at
          ? new Date(r.created_at).toLocaleDateString('fa-IR')
          : new Date().toLocaleDateString('fa-IR'),
        status: statusLabel,
        stage,
        shippingName: r.shipping_method || 'پست پیشتاز',
        paymentName: r.payment_method === 'cod' ? 'پرداخت هنگام تحویل' : 'پرداخت آنلاین زرین‌پال',
        subtotal: Number(r.subtotal || r.total_amount || 0),
        discount: Number(r.discount_amount || 0),
        shipping: Number(r.shipping_cost || 0),
        total: Number(r.total_amount || 0),
        addressText: r.customer_address || '',
        items: parsedItems,
      };
    });

    return NextResponse.json({ ok: true, orders });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در دریافت سفارش‌ها' },
      { status: 500 }
    );
  }
}