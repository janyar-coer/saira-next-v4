// src/app/api/products/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { listProductsQuerySchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = listProductsQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      search: searchParams.get('search') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
    });
    const result = await productService.listActive(q.page, q.limit, {
      category: q.category,
      search: q.search,
      sortBy: q.sortBy,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}