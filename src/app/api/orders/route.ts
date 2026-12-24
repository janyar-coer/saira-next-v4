// src/app/api/orders/route.ts
import { assertSameOrigin } from '@/core/http/origin-guard';
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { getOptionalUser, requireUser } from '@/modules/auth/auth.guard';
import { createOrderSchema } from '@/modules/order/order.schema';
import { orderService } from '@/modules/order/order.service';

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const q = querySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    const result = await orderService.listUserOrders(user.id, q.page, q.limit);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = createOrderSchema.parse(await req.json());
    const user = await getOptionalUser();

    const order = await orderService.createOrder(
      user ? user.id : null,
      body
    );

    return ok(order, 201);
  } catch (err) {
    return handleError(err);
  }
}