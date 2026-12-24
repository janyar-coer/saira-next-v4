import { ok, handleError } from '@/core/http/api-response';
import { clearStoreSessionCookie } from '@/modules/auth/auth.session';

export async function POST() {
  try {
    clearStoreSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleError(err);
  }
}