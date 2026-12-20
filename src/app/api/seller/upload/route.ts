// src/app/api/seller/upload/route.ts
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { requireUser } from '@/modules/auth/auth.guard';
import { findSellerByUserId } from '@/modules/seller/seller.repository';

async function requireSellerOrAdmin() {
  const user = await requireUser();
  if (user.role === 'admin') return user;

  const seller = await findSellerByUserId(user.id);
  if (!seller || seller.status !== 'approved') {
    throw new AppError('دسترسی لازم را ندارید', 403, 'FORBIDDEN');
  }
  return user;
}

export async function POST(req: Request) {
  try {
    await requireSellerOrAdmin();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) throw AppError.badRequest('فایلی انتخاب نشده است');

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name) || '.jpg';
    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}${ext}`;

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, fileName), buffer);

    return ok({ url: `/uploads/${fileName}` });
  } catch (err) {
    return handleError(err);
  }
}