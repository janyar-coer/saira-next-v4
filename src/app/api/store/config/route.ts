import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await query<any[]>('SELECT * FROM store_config WHERE id = 1');
    const cfg = rows[0] || {};
    return NextResponse.json({
      brandFa: cfg.brand_fa || 'سایرا شاپ',
      brandEn: cfg.brand_en || 'SAIRA SHOP',
      topbarText: cfg.topbar_text || '',
      discountCode: cfg.discount_code || 'SAIRA10',
      discountPercent: Number(cfg.discount_percent || 0),
      heroSlides: typeof cfg.hero_slides === 'string' ? JSON.parse(cfg.hero_slides) : cfg.hero_slides || [],
      categories: typeof cfg.categories === 'string' ? JSON.parse(cfg.categories) : cfg.categories || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'عدم دسترسی مدیر' }, { status: 403 });
  }

  try {
    const body = await req.json();
    await query(
      `UPDATE store_config SET 
        brand_fa = ?, brand_en = ?, topbar_text = ?, 
        discount_code = ?, discount_percent = ?, 
        hero_slides = ?, categories = ? 
       WHERE id = 1`,
      [
        body.brandFa,
        body.brandEn,
        body.topbarText,
        body.discountCode,
        Number(body.discountPercent || 0),
        JSON.stringify(body.heroSlides || []),
        JSON.stringify(body.categories || []),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}