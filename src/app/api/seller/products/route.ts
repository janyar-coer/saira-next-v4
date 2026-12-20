// src/app/api/seller/products/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { listProductsQuerySchema } from '@/modules/product/product.schema';
import { createProductSchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';
import { requireApprovedSeller } from '@/modules/seller/seller.guard';

export async function GET(req: Request) {
  try {
    const { seller } = await requireApprovedSeller();
    const { searchParams } = new URL(req.url);
    const query = listProductsQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });

    const result = await productService.listForManagement({
      page: query.page,
      limit: query.limit,
      sellerId: seller.id,
      includeInactive: true,
    });

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { seller } = await requireApprovedSeller();
    const body = createProductSchema.parse(await req.json());

    // فروشنده نمی‌تواند sellerId را دستکاری کند
    const result = await productService.create({
      ...body,
      sellerId: seller.id,
    });

    return ok(result, 201);
  } catch (err) {
    return handleError(err);
  }
}