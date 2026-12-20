// src/app/api/admin/users/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { listUsers } from '@/modules/auth/auth.repository';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  role: z.enum(['customer', 'admin']).optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      role: searchParams.get('role') ?? undefined,
    });

    const result = await listUsers({
      page: q.page,
      limit: q.limit,
      role: q.role,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}