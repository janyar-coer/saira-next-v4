// src/modules/product/product.schema.ts
import { z } from 'zod';

export const productIdSchema = z.coerce.number().int().positive();

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const createProductSchema = z.object({
  title: z.string().trim().min(2, 'عنوان محصول حداقل ۲ کاراکتر است').max(255),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(255)
    .regex(/^[a-z0-9-]+$/, 'اسلاگ فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد'),
  description: z.string().trim().nullable().optional(),
  price: z.coerce.number().int().nonnegative('قیمت نمی‌تواند منفی باشد'),
  stock: z.coerce.number().int().nonnegative('موجودی نمی‌تواند منفی باشد').default(0),
  isActive: z.boolean().optional().default(true),
  sellerId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
const queryBoolean = z.preprocess((val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    return ['1', 'true', 'yes'].includes(val.toLowerCase());
  }
  return false;
}, z.boolean().default(false));

export const listManagementQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sellerId: z.coerce.number().int().positive().optional(),
  includeInactive: queryBoolean,
});