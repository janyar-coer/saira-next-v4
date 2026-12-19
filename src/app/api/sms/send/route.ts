import { NextResponse } from 'next/server';
import { normalizePhone, signToken } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();
    const cleanPhone = normalizePhone(phone || '');

    if (!/^09\d{9}$/.test(cleanPhone)) {
      return NextResponse.json({ ok: false, error: 'شماره موبایل معتبر نیست' }, { status: 400 });
    }

    const code = Math.floor(10000 + Math.random() * 90000).toString();
    const challenge = signToken({
      phone: cleanPhone,
      code,
      exp: Date.now() + 3 * 60 * 1000,
    });

    const apiKey = (process.env.MELIPAYAMAK_API_KEY || '').trim();
    const bodyId = Number(
      process.env.MELIPAYAMAK_OTP_BODY_ID ||
        process.env.MELIPAYAMAK_PATTERN_OTP ||
        618926
    );

    if (apiKey) {
      const endpoint = `https://console.melipayamak.com/api/send/shared/${encodeURIComponent(apiKey)}`;
      const smsRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          bodyId,
          to: cleanPhone,
          args: [code],
        }),
      });

      const rawText = await smsRes.text();
      let smsData: any = {};
      try {
        smsData = JSON.parse(rawText);
      } catch {
        smsData = { raw: rawText };
      }

      if (!smsRes.ok || (smsData?.status && !smsData?.recId)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              smsData?.status ||
              smsData?.message ||
              `خطا در ارسال پیامک (کد ${smsRes.status})`,
          },
          { status: 502 }
        );
      }
    } else {
      console.log(`[DEV OTP] Phone: ${cleanPhone}, Code: ${code}`);
    }

    return NextResponse.json({ ok: true, challenge });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطای داخلی سرور' },
      { status: 500 }
    );
  }
}