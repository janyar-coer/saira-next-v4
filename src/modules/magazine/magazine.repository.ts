// src/modules/magazine/magazine.repository.ts
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import type {
  MagazineArticleDTO,
  MagazineSection,
  CreateMagazineInput,
} from './magazine.types';

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS magazine_articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(180) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category_slug VARCHAR(64) NOT NULL DEFAULT 'style-guide',
  category_title VARCHAR(100) NOT NULL DEFAULT 'استایل و ست کردن',
  excerpt TEXT NOT NULL,
  cover_image VARCHAR(255) NOT NULL DEFAULT '/uploads/pic/hero.webp',
  cover_alt VARCHAR(255) NOT NULL DEFAULT '',
  author_name VARCHAR(120) NOT NULL DEFAULT 'تحریریه سایرا شاپ',
  read_time INT NOT NULL DEFAULT 5,
  published_at VARCHAR(32) NOT NULL DEFAULT '2026-12-01',
  seo_title VARCHAR(255) NOT NULL DEFAULT '',
  seo_description TEXT NULL,
  related_product_category VARCHAR(100) NOT NULL DEFAULT 'همه محصولات',
  sections_json LONGTEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_mag_cat (category_slug),
  KEY idx_mag_pub (is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

interface ArticleRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  category_slug: string;
  category_title: string;
  excerpt: string;
  cover_image: string;
  cover_alt: string;
  author_name: string;
  read_time: number;
  published_at: string;
  seo_title: string;
  seo_description: string | null;
  related_product_category: string;
  sections_json: string;
  is_published: number;
  created_at: string;
}

function parseSections(raw: unknown): MagazineSection[] {
  try {
    if (typeof raw === 'string') {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    if (Array.isArray(raw)) return raw;
    return [];
  } catch {
    return [];
  }
}

function toArticleDTO(row: ArticleRow): MagazineArticleDTO {
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    category_slug: row.category_slug,
    category_title: row.category_title,
    excerpt: row.excerpt,
    cover_image: row.cover_image || '/uploads/pic/hero.webp',
    cover_alt: row.cover_alt || row.title,
    author_name: row.author_name || 'تحریریه سایرا شاپ',
    read_time: Number(row.read_time ?? 5),
    published_at: row.published_at || '2026-12-01',
    seo_title: row.seo_title || `${row.title} | مجله سایرا شاپ`,
    seo_description: row.seo_description || row.excerpt,
    related_product_category:
      row.related_product_category || 'همه محصولات',
    sections: parseSections(row.sections_json),
    is_published: Boolean(row.is_published),
  };
}

export async function ensureMagazineTable(): Promise<void> {
  await getPool().query(CREATE_TABLE_SQL);
}

export async function listMagazineArticles(
  filter: { includeUnpublished?: boolean } = {},
  conn?: PoolConnection
): Promise<MagazineArticleDTO[]> {
  const executor = conn ?? getPool();
  const where = filter.includeUnpublished ? '' : 'WHERE is_published = 1';

  const [rows] = await executor.execute<ArticleRow[]>(
    `SELECT id, slug, title, category_slug, category_title, excerpt, cover_image,
            cover_alt, author_name, read_time, published_at, seo_title,
            seo_description, related_product_category, sections_json,
            is_published, created_at
     FROM magazine_articles ${where}
     ORDER BY id DESC`
  );
  return rows.map(toArticleDTO);
}

export async function findMagazineArticleById(
  id: number,
  conn?: PoolConnection
): Promise<MagazineArticleDTO | null> {
  const executor = conn ?? getPool();
  const [rows] = await executor.execute<ArticleRow[]>(
    `SELECT id, slug, title, category_slug, category_title, excerpt, cover_image,
            cover_alt, author_name, read_time, published_at, seo_title,
            seo_description, related_product_category, sections_json,
            is_published, created_at
     FROM magazine_articles WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length ? toArticleDTO(rows[0]) : null;
}

export async function createMagazineArticle(
  input: CreateMagazineInput,
  conn?: PoolConnection
): Promise<number> {
  const executor = conn ?? getPool();
  const [result] = await executor.execute<ResultSetHeader>(
    `INSERT INTO magazine_articles
      (slug, title, category_slug, category_title, excerpt, cover_image, cover_alt,
       author_name, read_time, published_at, seo_title, seo_description,
       related_product_category, sections_json, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.slug,
      input.title,
      input.category_slug,
      input.category_title,
      input.excerpt,
      input.cover_image,
      input.cover_alt,
      input.author_name,
      input.read_time,
      input.published_at,
      input.seo_title,
      input.seo_description,
      input.related_product_category,
      JSON.stringify(input.sections ?? []),
      input.is_published ? 1 : 0,
    ]
  );
  return result.insertId;
}

export async function updateMagazineArticle(
  id: number,
  input: CreateMagazineInput,
  conn?: PoolConnection
): Promise<boolean> {
  const executor = conn ?? getPool();
  const [result] = await executor.execute<ResultSetHeader>(
    `UPDATE magazine_articles SET
       slug = ?, title = ?, category_slug = ?, category_title = ?, excerpt = ?,
       cover_image = ?, cover_alt = ?, author_name = ?, read_time = ?,
       published_at = ?, seo_title = ?, seo_description = ?,
       related_product_category = ?, sections_json = ?, is_published = ?
     WHERE id = ?`,
    [
      input.slug,
      input.title,
      input.category_slug,
      input.category_title,
      input.excerpt,
      input.cover_image,
      input.cover_alt,
      input.author_name,
      input.read_time,
      input.published_at,
      input.seo_title,
      input.seo_description,
      input.related_product_category,
      JSON.stringify(input.sections ?? []),
      input.is_published ? 1 : 0,
      id,
    ]
  );
  return result.affectedRows > 0;
}

export async function deleteMagazineArticle(
  id: number,
  conn?: PoolConnection
): Promise<boolean> {
  const executor = conn ?? getPool();
  const [result] = await executor.execute<ResultSetHeader>(
    `DELETE FROM magazine_articles WHERE id = ?`,
    [id]
  );
  return result.affectedRows > 0;
}