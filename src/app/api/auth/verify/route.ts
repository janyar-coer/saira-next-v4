import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { verifyStoreOtpSchema } from '@/modules/auth/auth.schema';
import { authService } from '@/modules/auth/auth.service';
import { setStoreSessionCookie } from '@/modules/auth/auth.session';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = verifyStoreOtpSchema.parse(await req.json());
    const { user, token } = await authService.verifyOtpAndLoginStore(body);
    setStoreSessionCookie(token);
    // نقش واقعی به فروشگاه افشا نمی‌شود
    return ok({
      user: {
        id: user.id,
        phone: user.phone,
        fullName: user.fullName,
        email: user.email,
        role: 'customer',
      },
    });
  } catch (err) {
    return handleError(err);
  }
}