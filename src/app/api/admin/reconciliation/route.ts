// src/app/api/admin/reconciliation/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { orderService } from '@/modules/order/order.service';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function GET(req: Request) {
  try {
    await requirePermission(Permission.ORDERS_VIEW);
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });
    const result = await orderService.listAllOrders({
      page: q.page,
      limit: q.limit,
      needsReconciliation: true,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}