// src/modules/magazine/magazine.schema.ts
import { z } from 'zod';

const sectionSchema = z.object({
  heading: z.string().trim().min(1),
  body: z.string().trim().min(1),
  tip: z.string().optional(),
});

export const createMagazineSchema = z.object({
  slug: z.string().trim().min(2).max(180),
  title: z.string().trim().min(2).max(255),
  category_slug: z.string().trim().min(1).max(64).default('style-guide'),
  category_title: z.string().trim().min(1).max(100).default('استایل و ست کردن'),
  excerpt: z.string().trim().min(1),
  cover_image: z.string().trim().default('/uploads/pic/hero.webp'),
  cover_alt: z.string().trim().optional().default(''),
  author_name: z.string().trim().optional().default('تحریریه سایرا شاپ'),
  read_time: z.coerce.number().int().positive().default(5),
  published_at: z.string().trim().optional().default('2026-12-01'),
  seo_title: z.string().trim().optional().default(''),
  seo_description: z.string().trim().optional().default(''),
  related_product_category: z.string().trim().optional().default('همه محصولات'),
  sections: z.array(sectionSchema).min(1),
  is_published: z.boolean().optional().default(true),
});