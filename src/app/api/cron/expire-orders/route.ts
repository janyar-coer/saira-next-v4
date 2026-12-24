// src/app/api/cron/expire-orders/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { getEnv } from '@/core/config/env';
import { requireAdmin } from '@/modules/auth/auth.guard';
import { orderService } from '@/modules/order/order.service';

async function handler(req: Request) {
  try {
    const env = getEnv();
    const secretHeader = req.headers.get('x-cron-secret') ?? '';
    const hasValidSecret =
      Boolean(env.CRON_SECRET) && secretHeader === env.CRON_SECRET;

    if (!hasValidSecret) {
      await requireAdmin();
    }

    const { searchParams } = new URL(req.url);
    const limitRaw = Number(searchParams.get('limit') ?? 100);
    const limit =
      Number.isFinite(limitRaw) && limitRaw > 0
        ? Math.min(limitRaw, 500)
        : 100;

    const result = await orderService.expireStalePendingOrders(limit);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  return handler(req);
}

export async function GET(req: Request) {
  return handler(req);
}