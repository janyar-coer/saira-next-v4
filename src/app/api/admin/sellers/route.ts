// src/app/api/admin/sellers/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { listSellers } from '@/modules/seller/seller.repository';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      status: searchParams.get('status') ?? undefined,
    });

    const result = await listSellers({
      page: q.page,
      limit: q.limit,
      status: q.status,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}