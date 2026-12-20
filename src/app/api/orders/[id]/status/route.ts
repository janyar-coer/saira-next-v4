// src/app/api/orders/[id]/status/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { OrderStatus } from '@/domain/enums';
import { orderService } from '@/modules/order/order.service';

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const bodySchema = z.object({
  status: z.enum([
    OrderStatus.PENDING,
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
    OrderStatus.FAILED,
    OrderStatus.CANCELLED,
  ]),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const { id } = paramsSchema.parse(params);
    const body = bodySchema.parse(await req.json());

    const order = await orderService.updateOrderStatusByAdmin(id, body.status);
    return ok(order);
  } catch (err) {
    return handleError(err);
  }
}