// src/app/api/seller/products/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { updateProductSchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';
import { requireApprovedSeller } from '@/modules/seller/seller.guard';

const paramsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { seller } = await requireApprovedSeller();
    const { id } = paramsSchema.parse(params);

    const product = await productService.getById(id);
    if (product.sellerId !== seller.id) {
      throw new AppError('دسترسی به این محصول مجاز نیست', 403, 'FORBIDDEN');
    }

    const body = updateProductSchema.parse(await req.json());
    const { sellerId: _ignore, ...safeBody } = body;

    const result = await productService.update(id, safeBody);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}