// src/app/api/products/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { updateProductSchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

const paramSchema = z.object({
  id: z.string().min(1),
});

async function resolveProduct(rawId: string) {
  const numeric = Number(rawId);
  if (Number.isInteger(numeric) && numeric > 0) {
    return productService.getById(numeric);
  }
  return productService.getBySlug(rawId);
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = paramSchema.parse(params);
    const product = await resolveProduct(id);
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
    await requireAdmin();
    const { id } = paramSchema.parse(params);
    const product = await resolveProduct(id);

    const body = updateProductSchema.parse(await req.json());
    const result = await productService.update(product.id, body);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}