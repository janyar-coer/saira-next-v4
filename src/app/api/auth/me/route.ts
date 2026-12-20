// src/app/api/auth/me/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { getOptionalUser } from '@/modules/auth/auth.guard';

export async function GET() {
  try {
    const user = await getOptionalUser();
    return ok({ user: user ?? null });
  } catch (err) {
    return handleError(err);
  }
}