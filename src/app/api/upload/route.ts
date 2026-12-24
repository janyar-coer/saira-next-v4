// src/app/api/upload/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { saveUploadedImage } from '@/core/security/upload';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await requirePermission(Permission.PRODUCTS_MANAGE);
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) throw AppError.badRequest('فایلی انتخاب نشده است');
    const result = await saveUploadedImage(file);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}