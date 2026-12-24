// src/app/api/admin/sellers/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { updateSellerSchema } from '@/modules/seller/seller.schema';
import { sellerService } from '@/modules/seller/seller.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.SELLERS_VIEW);
    const { id } = paramsSchema.parse(params);
    const seller = await sellerService.getById(id);
    return ok(seller);
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    assertSameOrigin(req);
    const user = await requirePermission(Permission.SELLERS_MANAGE);
    const { id } = paramsSchema.parse(params);
    const body = updateSellerSchema.parse(await req.json());

    const seller = await sellerService.update(id, body);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'seller_update',
      entityType: 'seller',
      entityId: seller.id,
      metadata: body,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(seller);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    assertSameOrigin(req);
    const user = await requirePermission(Permission.SELLERS_MANAGE);
    const { id } = paramsSchema.parse(params);

    const result = await sellerService.delete(id);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'seller_delete',
      entityType: 'seller',
      entityId: result.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}