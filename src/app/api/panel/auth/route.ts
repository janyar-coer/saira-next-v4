import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { normalizePhone, verifyToken } from '@/lib/auth';
import {
  PANEL_COOKIE_NAME,
  ensurePanelTablesAndOwner,
  getCurrentPanelUser,
  logAudit,
  signPanelToken,
  verifyPassword,
} from '@/lib/panel-auth';

function attachAuthCookie(res: NextResponse, token: string) {
  res.cookies.set(PANEL_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentPanelUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, authenticated: false }, { status: 401 });
    }
    return NextResponse.json({ ok: true, authenticated: true, user });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'خطای سرور' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensurePanelTablesAndOwner();
    const body = await req.json();
    const mode = String(body.mode || 'password');
    const pool = getPool();

    if (mode === 'otp') {
      const cleanPhone = normalizePhone(body.phone || '');
      const code = String(body.code || '').trim();
      const challenge = String(body.challenge || '').trim();

      if (!/^09\d{9}$/.test(cleanPhone) || !code) {
        return NextResponse.json(
          { ok: false, error: 'شماره موبایل و کد تایید الزامی است' },
          { status: 400 }
        );
      }

      const [userRows]: any = await pool.query(
        'SELECT `id`, `username`, `display_name`, `phone`, `role`, `is_active` FROM `panel_users` WHERE `phone` = ? LIMIT 1',
        [cleanPhone]
      );
      const panelUser = userRows?.[0];
      if (!panelUser) {
        return NextResponse.json(
          { ok: false, error: 'این شماره موبایل در کاربران پنل ثبت نشده است' },
          { status: 403 }
        );
      }
      if (!panelUser.is_active) {
        return NextResponse.json(
          { ok: false, error: 'این حساب کاربری غیرفعال شده است' },
          { status: 403 }
        );
      }

      const verifiedChallenge: any = challenge ? verifyToken(challenge) : null;
      const validChallenge =
        verifiedChallenge &&
        normalizePhone(verifiedChallenge.phone || '') === cleanPhone &&
        String(verifiedChallenge.code) === code &&
        Number(verifiedChallenge.exp || 0) > Date.now();

      if (!validChallenge) {
        await logAudit(panelUser.id, panelUser.username, 'panel_otp_failed', cleanPhone);
        return NextResponse.json(
          { ok: false, error: 'کد تایید نامعتبر یا منقضی شده است' },
          { status: 401 }
        );
      }

      const token = signPanelToken({
        userId: Number(panelUser.id),
        role: panelUser.role,
        exp: Date.now() + 12 * 60 * 60 * 1000,
      });

      await logAudit(panelUser.id, panelUser.username, 'panel_login_otp', cleanPhone);

      const res = NextResponse.json({
        ok: true,
        token,
        user: {
          id: panelUser.id,
          username: panelUser.username,
          display_name: panelUser.display_name,
          phone: panelUser.phone,
          role: panelUser.role,
        },
      });
      return attachAuthCookie(res, token);
    }

    // ورود با نام کاربری یا شماره موبایل + رمز عبور
    const identifier = String(body.username || body.identifier || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return NextResponse.json(
        { ok: false, error: 'نام کاربری و رمز عبور را وارد کنید' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(identifier);
    const [rows]: any = await pool.query(
      'SELECT * FROM `panel_users` WHERE LOWER(`username`) = LOWER(?) OR (`phone` != "" AND `phone` = ?) LIMIT 1',
      [identifier, normalizedPhone]
    );

    const user = rows?.[0];
    const passwordOk = user ? verifyPassword(password, user.password_hash) : false;

    if (!user || !passwordOk) {
      await logAudit(user?.id || null, identifier, 'panel_login_failed');
      return NextResponse.json(
        { ok: false, error: 'نام کاربری یا رمز عبور اشتباه است' },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        { ok: false, error: 'حساب کاربری شما غیرفعال شده است' },
        { status: 403 }
      );
    }

    const token = signPanelToken({
      userId: Number(user.id),
      role: user.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    await logAudit(user.id, user.username, 'panel_login_password');

    const res = NextResponse.json({
      ok: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        phone: user.phone,
        role: user.role,
      },
    });
    return attachAuthCookie(res, token);
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطای داخلی سرور' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentPanelUser(req);
  if (user) {
    await logAudit(user.id, user.username, 'panel_logout');
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PANEL_COOKIE_NAME, '', { maxAge: 0, path: '/' });
  return res;
}