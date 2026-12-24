import { ok, handleError } from '@/core/http/api-response';
import { getOptionalPanelUser } from '@/modules/auth/auth.guard';

export async function GET() {
  try {
    const user = await getOptionalPanelUser();
    return ok({
      user: user
        ? { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role }
        : null,
    });
  } catch (err) {
    return handleError(err);
  }
}