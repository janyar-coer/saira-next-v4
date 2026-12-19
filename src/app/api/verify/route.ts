import { NextResponse } from 'next/server';
import { getRoleByPhone, normalizePhone, signToken, verifyToken } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { phone, code, challenge } = await req.json();
    const cleanPhone = normalizePhone(phone || '');

    const decoded = verifyToken<{ phone: string; code: string; exp: number }>(challenge || '');
    if (!decoded || decoded.phone !== cleanPhone || decoded.code !== String(code).trim()) {
      return NextResponse.json({ ok: false, error: 'کد تایید اشتباه یا منقضی شده است' }, { status: 401 });
    }

    const role = getRoleByPhone(cleanPhone);
    const sessionToken = signToken({
      phone: cleanPhone,
      role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // اعتبار ۷ روز
    });

    const res = NextResponse.json({ ok: true, phone: cleanPhone, role });
    res.cookies.set('saira_session', sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}