import { ok, handleError } from '@/core/http/api-response';
import { clearPanelSessionCookie } from '@/modules/auth/auth.session';

export async function POST() {
  try {
    clearPanelSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleError(err);
  }
}