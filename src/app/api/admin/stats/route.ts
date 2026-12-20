// src/app/api/admin/stats/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { getAdminStats } from '@/modules/admin/stats.service';

export async function GET() {
  try {
    await requireAdmin();
    const stats = await getAdminStats();
    return ok(stats);
  } catch (err) {
    return handleError(err);
  }
}