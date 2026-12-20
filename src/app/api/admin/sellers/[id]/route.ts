// src/app/api/admin/sellers/[id]/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { requireAdmin } from '@/modules/auth/auth.guard';
import {
  findSellerById,
  updateSellerStatus,
} from '@/modules/seller/seller.repository';

const paramsSchema = z.object({ id: z.coerce.number().int().positive() });
const bodySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const { id } = paramsSchema.parse(params);
    const body = bodySchema.parse(await req.json());

    const result = await withTransaction(async (conn) => {
      const seller = await findSellerById(id, conn);
      if (!seller) throw AppError.notFound('فروشنده یافت نشد');

      await updateSellerStatus(conn, id, body.status);
      return { id, status: body.status };
    });

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}