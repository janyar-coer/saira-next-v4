import { ok, handleError } from '@/core/http/api-response';
import { getOptionalUser } from '@/modules/auth/auth.guard';

export async function GET() {
  try {
    const user = await getOptionalUser();
    // بدون role واقعی
    return ok({
      user: user
        ? { id: user.id, phone: user.phone, fullName: user.fullName, email: user.email, role: 'customer' }
        : null,
    });
  } catch (err) {
    return handleError(err);
  }
}