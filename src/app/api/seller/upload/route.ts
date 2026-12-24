// src/app/api/seller/upload/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { requirePanelUser } from '@/modules/auth/auth.guard';
import { findSellerByUserId } from '@/modules/seller/seller.repository';
import { saveUploadedImage } from '@/core/security/upload';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requirePanelUser();

    // فروشنده‌ی تاییدشده یا ادمین/مالک اجازه دارد
    const isAdmin = user.role === 'owner' || user.role === 'admin';
    if (!isAdmin) {
      const seller = await findSellerByUserId(user.id);
      if (!seller || seller.status !== 'approved') {
        throw new AppError('فقط فروشنده تاییدشده یا ادمین مجاز است', 403, 'FORBIDDEN');
      }
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) throw AppError.badRequest('فایلی انتخاب نشده است');

    const result = await saveUploadedImage(file);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}