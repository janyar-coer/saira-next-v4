// src/app/api/admin/products/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { listManagementQuerySchema } from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);

    const query = listManagementQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      sellerId: searchParams.get('sellerId') ?? undefined,
      includeInactive: searchParams.get('includeInactive') ?? 'true',
    });

    const result = await productService.listForManagement({
      page: query.page,
      limit: query.limit,
      sellerId: query.sellerId,
      includeInactive: query.includeInactive,
    });

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}