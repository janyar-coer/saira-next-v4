import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await query<any[]>('SELECT * FROM products ORDER BY id DESC');
    const products = rows.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      price: Number(p.price),
      oldPrice: p.old_price ? Number(p.old_price) : null,
      isSpecial: Boolean(p.is_special),
      imageUrl: p.image_url,
      colors: typeof p.colors === 'string' ? JSON.parse(p.colors) : p.colors || [],
      sizes: typeof p.sizes === 'string' ? JSON.parse(p.sizes) : p.sizes || [],
      vendorPhone: p.vendor_phone,
      stock: Number(p.stock),
    }));
    return NextResponse.json(products);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = getSession();
  if (!session || (session.role !== 'admin' && session.role !== 'vendor')) {
    return NextResponse.json({ error: 'عدم دسترسی' }, { status: 403 });
  }

  try {
    const body = await req.json();
    await query(
      `INSERT INTO products (title, category, price, old_price, is_special, image_url, colors, sizes, vendor_phone, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.title,
        body.category || 'women',
        Number(body.price),
        body.oldPrice ? Number(body.oldPrice) : null,
        body.isSpecial ? 1 : 0,
        body.imageUrl,
        JSON.stringify(body.colors || []),
        JSON.stringify(body.sizes || []),
        session.role === 'vendor' ? session.phone : body.vendorPhone || null,
        Number(body.stock ?? 10),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getSession();
  if (!session || (session.role !== 'admin' && session.role !== 'vendor')) {
    return NextResponse.json({ error: 'عدم دسترسی' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get('id'));
    if (session.role === 'vendor') {
      await query('DELETE FROM products WHERE id = ? AND vendor_phone = ?', [id, session.phone]);
    } else {
      await query('DELETE FROM products WHERE id = ?', [id]);
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}