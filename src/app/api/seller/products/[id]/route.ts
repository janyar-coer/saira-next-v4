// src/app/api/seller/products/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { AppError } from '@/core/http/app-error';
import { requirePanelUser } from '@/modules/auth/auth.guard';
import { findSellerByUserId } from '@/modules/seller/seller.repository';
import { updateProductSchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });

async function requireSeller() {
  const user = await requirePanelUser();
  const seller = await findSellerByUserId(user.id);
  if (!seller || seller.status !== 'approved') {
    throw new AppError('فقط فروشنده تاییدشده مجاز است', 403, 'FORBIDDEN');
  }
  return { user, seller };
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    assertSameOrigin(req);
    const { seller } = await requireSeller();
    const { id } = paramsSchema.parse(params);

    const product = await productService.getById(id);
    if (product.sellerId !== seller.id) {
      throw new AppError('این محصول متعلق به شما نیست', 403, 'FORBIDDEN');
    }

    const body = updateProductSchema.parse(await req.json());
    const { sellerId: _ignore, ...safeBody } = body;
    const updated = await productService.update(id, safeBody);
    return ok(updated);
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
    const { seller } = await requireSeller();
    const { id } = paramsSchema.parse(params);

    const product = await productService.getById(id);
    if (product.sellerId !== seller.id) {
      throw new AppError('این محصول متعلق به شما نیست', 403, 'FORBIDDEN');
    }

    const result = await productService.delete(id);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}