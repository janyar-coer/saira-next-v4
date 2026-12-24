// src/app/api/admin/sellers/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import {
  createSellerSchema,
  listSellersQuerySchema,
} from '@/modules/seller/seller.schema';
import { sellerService } from '@/modules/seller/seller.service';

export async function GET(req: Request) {
  try {
    await requirePermission(Permission.SELLERS_VIEW);
    const { searchParams } = new URL(req.url);
    const q = listSellersQuerySchema.parse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      status: searchParams.get('status') ?? undefined,
    });
    const result = await sellerService.list({
      page: q.page,
      limit: q.limit,
      status: q.status,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requirePermission(Permission.SELLERS_MANAGE);
    const body = createSellerSchema.parse(await req.json());

    const seller = await sellerService.create(body);
    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'seller_create',
      entityType: 'seller',
      entityId: seller.id,
      metadata: { shopName: seller.shopName },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return ok(seller, 201);
  } catch (err) {
    return handleError(err);
  }
}