// src/core/security/upload.ts
import path from 'path';
import { writeFile, mkdir } from 'fs/promises';
import { AppError } from '@/core/http/app-error';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function saveUploadedImage(
  file: File
): Promise<{ url: string; filename: string }> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw AppError.badRequest('فرمت فایل باید JPG، PNG یا WEBP باشد');
  }
  if (file.size === 0) throw AppError.badRequest('فایل خالی است');
  if (file.size > MAX_SIZE_BYTES) {
    throw AppError.badRequest('حجم فایل بیش از ۵ مگابایت است');
  }

  const extRaw = path.extname(file.name || '').toLowerCase();
  const ext = ALLOWED_EXT.has(extRaw) ? extRaw : '.jpg';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return { url: `/uploads/${filename}`, filename };
}