// src/app/api/products/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { productService } from '@/modules/product/product.service';

const paramSchema = z.object({ id: z.string().min(1) });

async function resolveProduct(raw: string) {
  const numeric = Number(raw);
  if (Number.isInteger(numeric) && numeric > 0) {
    return productService.getById(numeric);
  }
  return productService.getBySlug(raw);
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = paramSchema.parse(params);
    const product = await resolveProduct(id);
    if (!product.isActive) throw AppError.notFound('محصول یافت نشد');
    return ok(product);
  } catch (err) {
    return handleError(err);
  }
}