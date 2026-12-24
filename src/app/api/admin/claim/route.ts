import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { hashPassword } from '@/core/security/password';
import { requireUser } from '@/modules/auth/auth.guard';
import { claimAdminSchema } from '@/modules/auth/auth.schema';
import { setUserRole, updatePassword, incrementTokenVersion } from '@/modules/auth/auth.repository';
import { getPool } from '@/core/db/connection';
import type { RowDataPacket } from 'mysql2/promise';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = claimAdminSchema.parse(await req.json());
    const user = await requireUser(); // باید در فروشگاه لاگین کرده باشد

    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM users WHERE role = 'owner'`
    );
    if (Number(rows[0]?.cnt ?? 0) > 0) {
      throw AppError.conflict('ادمین اصلی قبلاً تعیین شده است');
    }

    const hash = await hashPassword(body.password);
    await withTransaction(async (conn) => {
      await setUserRole(user.id, 'owner', conn);
      await updatePassword(user.id, hash, conn);
      await incrementTokenVersion(user.id, conn);
    });

    return ok({ userId: user.id, role: 'owner' });
  } catch (err) {
    return handleError(err);
  }
}