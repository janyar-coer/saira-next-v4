// src/app/api/admin/orders/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { orderService } from '@/modules/order/order.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.ORDERS_VIEW);
    const { id } = paramsSchema.parse(params);
    // بدون userId → دسترسی کامل ادمین
    const order = await orderService.getOrderById(id);
    return ok(order);
  } catch (err) {
    return handleError(err);
  }
}