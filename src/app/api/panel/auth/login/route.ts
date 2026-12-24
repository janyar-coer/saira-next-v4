import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { AppError } from '@/core/http/app-error';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import {
  isLoginBlocked,
  recordLoginAttempt,
  clearLoginAttempts,
} from '@/core/security/rate-limit';
import { panelLoginSchema } from '@/modules/auth/auth.schema';
import { authService } from '@/modules/auth/auth.service';
import { setPanelSessionCookie } from '@/modules/auth/auth.session';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = panelLoginSchema.parse(await req.json());
    const meta = getRequestMeta(req);

    // محدودیت نرخ ورود (بر اساس شماره موبایل)
    const block = await isLoginBlocked(body.phone);
    if (block.blocked) {
      throw new AppError(
        `حساب به‌طور موقت قفل شده است؛ ${block.retryAfterMinutes} دقیقه دیگر تلاش کنید`,
        429,
        'LOGIN_LOCKED'
      );
    }

    let result;
    try {
      if (body.mode === 'password') {
        result = await authService.loginPanelWithPassword(body.phone, body.password);
      } else {
        result = await authService.loginPanelWithOtp({
          phone: body.phone,
          code: body.code,
          challenge: body.challenge,
        });
      }
    } catch (err) {
      await recordLoginAttempt(body.phone, false, meta.ip, meta.userAgent);
      throw err;
    }

    await clearLoginAttempts(body.phone);
    await recordLoginAttempt(body.phone, true, meta.ip, meta.userAgent);
    await writeAudit({
      userId: result.user.id,
      action: 'panel_login',
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    setPanelSessionCookie(result.token);
    return ok({
      user: {
        id: result.user.id,
        phone: result.user.phone,
        fullName: result.user.fullName,
        role: result.user.role,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}