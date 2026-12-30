// src/app/api/admin/orders/[id]/resolve-reconciliation/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { orderService } from '@/modules/order/order.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

const bodySchema = z.object({
  resolution: z.enum(['refunded', 'manual_fulfill']),
  note: z.string().trim().min(3, 'توضیح کوتاه الزامی است').max(500),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    assertSameOrigin(req);
    const user = await requirePermission(Permission.ORDERS_MANAGE);
    const { id } = paramsSchema.parse(params);
    const body = bodySchema.parse(await req.json());

    const order = await orderService.resolveReconciliation(
      id,
      body.resolution,
      body.note
    );

    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'order_resolve_reconciliation',
      entityType: 'order',
      entityId: order.id,
      metadata: {
        resolution: body.resolution,
        note: body.note,
        orderCode: order.orderCode,
      },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return ok(order);
  } catch (err) {
    return handleError(err);
  }
}