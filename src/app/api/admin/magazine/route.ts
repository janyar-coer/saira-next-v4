// src/app/api/admin/magazine/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { AppError } from '@/core/http/app-error';
import { requireAdmin } from '@/modules/auth/auth.guard';
import {
  ensureMagazineTable,
  listMagazineArticles,
  createMagazineArticle,
  updateMagazineArticle,
  deleteMagazineArticle,
  findMagazineArticleById,
} from '@/modules/magazine/magazine.repository';
import { createMagazineSchema } from '@/modules/magazine/magazine.schema';

export async function GET(req: Request) {
  try {
    await requireAdmin();
    await ensureMagazineTable();
    const { searchParams } = new URL(req.url);
    const includeUnpublished = searchParams.get('includeUnpublished') !== '0';
    const articles = await listMagazineArticles({ includeUnpublished });
    return ok({ articles });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    await ensureMagazineTable();
    const body = createMagazineSchema.parse(await req.json());
    const id = await createMagazineArticle(body);
    const article = await findMagazineArticleById(id);
    return ok({ id, article }, 201);
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    await ensureMagazineTable();
    const body = await req.json();

    const idRaw = body?.id;
    const id = Number(idRaw);
    if (!id || !Number.isInteger(id) || id <= 0) {
      throw AppError.badRequest('شناسه مقاله برای ویرایش الزامی است');
    }

    const parsed = createMagazineSchema.parse(body);
    const updated = await updateMagazineArticle(id, parsed);
    if (!updated) throw AppError.notFound('مقاله یافت نشد');

    const article = await findMagazineArticleById(id);
    return ok({ id, article });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    await ensureMagazineTable();

    const { searchParams } = new URL(req.url);
    const idRaw = searchParams.get('id');
    const id = Number(idRaw);
    if (!id || !Number.isInteger(id) || id <= 0) {
      throw AppError.badRequest('شناسه مقاله نامعتبر است');
    }

    const deleted = await deleteMagazineArticle(id);
    if (!deleted) throw AppError.notFound('مقاله یافت نشد');

    return ok({ deleted: true, id });
  } catch (err) {
    return handleError(err);
  }
}