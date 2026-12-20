// src/app/api/auth/logout/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { clearSessionCookie } from '@/modules/auth/auth.session';

export async function POST() {
  try {
    clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleError(err);
  }
}