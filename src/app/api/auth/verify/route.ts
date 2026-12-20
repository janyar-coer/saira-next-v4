// src/app/api/auth/verify/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { authService } from '@/modules/auth/auth.service';
import { setSessionCookie } from '@/modules/auth/auth.session';

const bodySchema = z.object({
  phone: z.string().min(1),
  code: z.string().length(5, 'کد تایید باید ۵ رقمی باشد'),
  challenge: z.string().min(10),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());
    const { user, token } = await authService.verifyOtpAndLogin(body);
    setSessionCookie(token);
    return ok({ user });
  } catch (err) {
    return handleError(err);
  }
}