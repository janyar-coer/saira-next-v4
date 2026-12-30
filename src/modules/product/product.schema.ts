// src/modules/product/product.schema.ts
import { z } from 'zod';

export const productIdSchema = z.coerce.number().int().positive();

export const productColorSchema = z.object({
  name: z.string().trim().min(1).max(60),
  hex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{3,6}$/, 'کد رنگ باید فرمت هگز معتبر داشته باشد')
    .default('#304b3d'),
});

export const productSkuInputSchema = z.object({
  size: z.string().trim().max(60).default(''),
  color: z.string().trim().max(60).default(''),
  stockQuantity: z.coerce.number().int().nonnegative().default(0),
  skuCode: z.string().trim().max(100).nullable().optional(),
  priceOverride: z.coerce.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  category: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: z
    .enum(['newest', 'oldest', 'price-asc', 'price-desc'])
    .default('newest'),
});

const queryBoolean = z.preprocess((val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const v = val.trim().toLowerCase();
    if (v === '1' || v === 'true' || v === 'yes') return true;
    if (v === '0' || v === 'false' || v === 'no' || v === '') return false;
  }
  if (val === undefined || val === null) return false;
  return Boolean(val);
}, z.boolean().default(false));

const optionalQueryBoolean = z.preprocess(
  (val) => {
    if (val === undefined || val === null || val === '') return undefined;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') {
      const v = val.trim().toLowerCase();
      if (v === '1' || v === 'true' || v === 'yes') return true;
      if (v === '0' || v === 'false' || v === 'no') return false;
    }
    return undefined;
  },
  z.boolean().optional()
);

export const listManagementQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sellerId: z.coerce.number().int().positive().optional(),
  includeInactive: queryBoolean,
  category: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
  isFeatured: optionalQueryBoolean,
  isNew: optionalQueryBoolean,
  sortBy: z
    .enum(['newest', 'oldest', 'price-asc', 'price-desc'])
    .default('newest'),
});

export const createProductSchema = z.object({
  title: z.string().trim().min(2, 'عنوان حداقل ۲ کاراکتر است').max(255),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(255)
    .regex(/^[a-z0-9-]+$/, 'اسلاگ فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد'),
  description: z.string().trim().nullable().optional(),
  shortDesc: z.string().trim().nullable().optional(),
  category: z.string().trim().min(1).max(100).default('پوشاک'),
  brand: z.string().trim().min(1).max(150).default('سایرا شاپ'),
  sku: z.string().trim().max(100).nullable().optional(),

  price: z.coerce.number().int().nonnegative('قیمت نمی‌تواند منفی باشد').default(0),
  oldPrice: z.coerce.number().int().nonnegative().default(0),
  salePrice: z.coerce.number().int().nonnegative().default(0),

  lowStock: z.coerce.number().int().nonnegative().default(3),

  isActive: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(false),

  images: z.array(z.string().trim().min(1)).optional().default([]),
  sizes: z.array(z.string().trim().min(1)).optional().default([]),
  colors: z.array(productColorSchema).optional().default([]),

  material: z.string().trim().nullable().optional(),
  weight: z.string().trim().nullable().optional(),
  dimensions: z.string().trim().nullable().optional(),
  origin: z.string().trim().nullable().optional(),
  care: z.string().trim().nullable().optional(),
  features: z.string().trim().nullable().optional(),

  seoTitle: z.string().trim().nullable().optional(),
  seoDescription: z.string().trim().nullable().optional(),
  keywords: z.string().trim().nullable().optional(),
  imageAlt: z.string().trim().nullable().optional(),
  tags: z.string().trim().nullable().optional(),
  preparation: z.string().trim().nullable().optional(),
  allowComments: z.boolean().optional().default(true),
  showStock: z.boolean().optional().default(true),

  sellerId: z.coerce.number().int().positive().nullable().optional(),

  /** لیست SKUها. اگر خالی یا حذف شود، از sizes × colors با stock=0 ساخته می‌شود. */
  skus: z.array(productSkuInputSchema).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductSkuInput = z.infer<typeof productSkuInputSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type ListManagementQuery = z.infer<typeof listManagementQuerySchema>;