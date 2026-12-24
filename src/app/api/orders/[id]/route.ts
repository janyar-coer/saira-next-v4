// src/app/api/orders/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireUser } from '@/modules/auth/auth.guard';
import { orderService } from '@/modules/order/order.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireUser(); // فقط سشن فروشگاه
    const { id } = paramsSchema.parse(params);
    // ⚠️ حذف چک role === 'admin' — ادمین باید از /api/admin/orders استفاده کند
    const order = await orderService.getOrderById(id, user.id);
    return ok(order);
  } catch (err) {
    return handleError(err);
  }
}