// src/app/api/admin/claim/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { requireUser } from '@/modules/auth/auth.guard';

export async function POST() {
  try {
    const user = await requireUser();

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.execute<any[]>(
        `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'`
      );
      const adminCount = Number(rows[0]?.cnt ?? 0);
      if (adminCount > 0) {
        throw AppError.conflict('ادمین قبلاً تعیین شده است');
      }

      await conn.execute(
        `UPDATE users SET role = 'admin' WHERE id = ?`,
        [user.id]
      );

      return { userId: user.id, role: 'admin' as const };
    });

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}