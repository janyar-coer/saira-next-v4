// src/app/api/admin/products/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { updateProductSchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requirePermission(Permission.PRODUCTS_VIEW);
    const { id } = paramsSchema.parse(params);
    const product = await productService.getById(id);
    return ok(product);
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
    const user = await requirePermission(Permission.PRODUCTS_MANAGE);
    const { id } = paramsSchema.parse(params);
    const body = updateProductSchema.parse(await req.json());

    const product = await productService.update(id, body);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'product_update',
      entityType: 'product',
      entityId: product.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(product);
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
    const user = await requirePermission(Permission.PRODUCTS_MANAGE);
    const { id } = paramsSchema.parse(params);

    const result = await productService.delete(id);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'product_delete',
      entityType: 'product',
      entityId: result.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}