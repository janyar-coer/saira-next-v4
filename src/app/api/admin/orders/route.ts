// src/app/api/admin/orders/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { orderService } from '@/modules/order/order.service';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      paymentStatus: searchParams.get('paymentStatus') ?? undefined,
    });

    const result = await orderService.listAllOrders({
      page: q.page,
      limit: q.limit,
      status: q.status,
      paymentStatus: q.paymentStatus,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}