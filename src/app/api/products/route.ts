// src/app/api/products/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import {
  createProductSchema,
  listProductsQuerySchema,
} from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = listProductsQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    const result = await productService.listActive(query.page, query.limit);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = createProductSchema.parse(await req.json());
    const result = await productService.create(body);
    return ok(result, 201);
  } catch (err) {
    return handleError(err);
  }
}