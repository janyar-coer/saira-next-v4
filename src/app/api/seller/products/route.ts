// src/app/api/seller/products/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { AppError } from '@/core/http/app-error';
import { requirePanelUser } from '@/modules/auth/auth.guard';
import { findSellerByUserId } from '@/modules/seller/seller.repository';
import {
  createProductSchema,
  listProductsQuerySchema,
} from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

async function requireSeller() {
  const user = await requirePanelUser();
  const seller = await findSellerByUserId(user.id);
  if (!seller || seller.status !== 'approved') {
    throw new AppError('فقط فروشنده تاییدشده مجاز است', 403, 'FORBIDDEN');
  }
  return { user, seller };
}

export async function GET(req: Request) {
  try {
    const { seller } = await requireSeller();
    const { searchParams } = new URL(req.url);
    const q = listProductsQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      search: searchParams.get('search') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
    });
    const result = await productService.listForManagement({
      page: q.page,
      limit: q.limit,
      sellerId: seller.id,
      includeInactive: true,
      category: q.category,
      search: q.search,
      sortBy: q.sortBy,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const { seller } = await requireSeller();
    const body = createProductSchema.parse(await req.json());
    // فروشنده نمی‌تواند sellerId را دستکاری کند
    const product = await productService.create({ ...body, sellerId: seller.id });
    return ok(product, 201);
  } catch (err) {
    return handleError(err);
  }
}