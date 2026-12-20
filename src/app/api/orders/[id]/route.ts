// src/app/api/orders/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireUser } from '@/modules/auth/auth.guard';
import { orderService } from '@/modules/order/order.service';

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser();
    const { id } = paramsSchema.parse(params);

    // ادمین می‌تواند هر سفارشی را ببیند
    const order = await orderService.getOrderById(
      id,
      user.role === 'admin' ? undefined : user.id
    );

    return ok(order);
  } catch (err) {
    return handleError(err);
  }
}