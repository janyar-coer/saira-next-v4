// src/app/api/admin/products/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import {
  createProductSchema,
  listManagementQuerySchema,
} from '@/modules/product/product.schema';
import { productService } from '@/modules/product/product.service';

export async function GET(req: Request) {
  try {
    await requirePermission(Permission.PRODUCTS_VIEW);
    const { searchParams } = new URL(req.url);
    const q = listManagementQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      sellerId: searchParams.get('sellerId') ?? undefined,
      includeInactive: searchParams.get('includeInactive') ?? 'true',
      category: searchParams.get('category') ?? undefined,
      search: searchParams.get('search') ?? undefined,
      isFeatured: searchParams.get('isFeatured') ?? undefined,
      isNew: searchParams.get('isNew') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
    });
    const result = await productService.listForManagement({
      page: q.page,
      limit: q.limit,
      sellerId: q.sellerId,
      includeInactive: q.includeInactive,
      category: q.category,
      search: q.search,
      isFeatured: q.isFeatured,
      isNew: q.isNew,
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
    const user = await requirePermission(Permission.PRODUCTS_MANAGE);
    const body = createProductSchema.parse(await req.json());

    const product = await productService.create(body);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'product_create',
      entityType: 'product',
      entityId: product.id,
      metadata: { title: product.title, slug: product.slug },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(product, 201);
  } catch (err) {
    return handleError(err);
  }
}