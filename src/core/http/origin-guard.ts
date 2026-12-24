// src/core/http/origin-guard.ts
import { getEnv } from '@/core/config/env';
import { AppError } from './app-error';

/**
 * محافظت CSRF بر اساس هدر Origin/Referer.
 * اگر درخواست از مرورگر باشد (Origin/Referer دارد)، باید با APP_URL هم‌مبدأ باشد.
 * درخواست‌های غیرمرورگری (بدون Origin) مجاز هستند (مثل curl یا server-to-server).
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get('origin') || req.headers.get('referer');
  if (!origin) return;

  try {
    const env = getEnv();
    const allowed = new URL(env.APP_URL).origin;
    const incoming = new URL(origin).origin;
    if (incoming !== allowed) {
      throw new AppError('درخواست از مبدأ غیرمجاز', 403, 'CSRF_BLOCKED');
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('درخواست از مبدأ غیرمجاز', 403, 'CSRF_BLOCKED');
  }
}