import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getSession();
  if (!session || (session.role !== 'admin' && session.role !== 'vendor')) {
    return NextResponse.json({ error: 'عدم دسترسی' }, { status: 403 });
  }

  try {
    const rows = await query<any[]>('SELECT * FROM orders ORDER BY id DESC LIMIT 200');
    const orders = rows.map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
      items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items || [],
    }));
    return NextResponse.json(orders);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = getSession();
  if (!session || (session.role !== 'admin' && session.role !== 'vendor')) {
    return NextResponse.json({ error: 'عدم دسترسی' }, { status: 403 });
  }

  try {
    const { id, status } = await req.json();
    await query('UPDATE orders SET status = ? WHERE id = ?', [status, Number(id)]);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}