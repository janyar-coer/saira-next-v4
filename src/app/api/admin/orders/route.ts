// src/app/api/admin/orders/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { orderService } from '@/modules/order/order.service';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
  reservationStatus: z.string().optional(),
  needsReconciliation: z
    .enum(['0', '1', 'true', 'false'])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return v === '1' || v === 'true';
    }),
  search: z.string().trim().max(100).optional(),
});

export async function GET(req: Request) {
  try {
    await requirePermission(Permission.ORDERS_VIEW);
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      paymentStatus: searchParams.get('paymentStatus') ?? undefined,
      reservationStatus: searchParams.get('reservationStatus') ?? undefined,
      needsReconciliation: searchParams.get('needsReconciliation') ?? undefined,
      search: searchParams.get('search') ?? undefined,
    });

    const result = await orderService.listAllOrders({
      page: q.page,
      limit: q.limit,
      status: q.status,
      paymentStatus: q.paymentStatus,
      reservationStatus: q.reservationStatus,
      needsReconciliation: q.needsReconciliation,
      search: q.search,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}