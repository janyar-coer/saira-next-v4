// src/modules/product/product.types.ts
import type { RowDataPacket } from 'mysql2/promise';
import type { SkuDTO } from '@/modules/inventory/sku.types';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductRow extends RowDataPacket {
  id: number;
  seller_id: number | null;
  title: string;
  slug: string;
  description: string | null;
  short_desc: string | null;
  category: string;
  brand: string;
  sku: string | null;
  price: number | string;
  old_price: number | string;
  sale_price: number | string;
  low_stock: number;
  is_active: number;
  featured: number;
  is_new: number;
  images_json: string | null;
  image_url: string | null;
  sizes_json: string | null;
  colors_json: string | null;
  material: string | null;
  weight: string | null;
  dimensions: string | null;
  origin: string | null;
  care: string | null;
  features: string | null;
  seo_title: string | null;
  seo_description: string | null;
  keywords: string | null;
  image_alt: string | null;
  tags: string | null;
  preparation: string | null;
  allow_comments: number;
  show_stock: number;
  created_at: string;
  updated_at: string;
}

export interface ProductDTO {
  id: number;
  sellerId: number | null;
  title: string;
  slug: string;
  description: string | null;
  shortDesc: string | null;
  category: string;
  brand: string;
  sku: string | null;
  price: number;
  oldPrice: number;
  salePrice: number;
  lowStock: number;
  isActive: boolean;
  featured: boolean;
  isNew: boolean;
  images: string[];
  imageUrl: string | null;
  sizes: string[];
  colors: ProductColor[];
  material: string | null;
  weight: string | null;
  dimensions: string | null;
  origin: string | null;
  care: string | null;
  features: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  keywords: string | null;
  imageAlt: string | null;
  tags: string | null;
  preparation: string | null;
  allowComments: boolean;
  showStock: boolean;
  /** لیست SKUهای این محصول (فقط در detail و admin) */
  skus?: SkuDTO[];
  /** مجموع موجودی واقعی همه‌ی SKUها (برای نمایش سریع) */
  totalStock?: number;
  /** مجموع موجودی قابل فروش همه‌ی SKUها = stock - reserved */
  availableStock?: number;
  createdAt: string;
  updatedAt: string;
}

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function parseColors(raw: string | null | undefined): ProductColor[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((c: any) => {
        if (typeof c === 'string') return { name: c, hex: '#304b3d' };
        return {
          name: String(c?.name || c?.color || ''),
          hex: String(c?.hex || '#304b3d'),
        };
      })
      .filter((c) => c.name);
  } catch {
    return [];
  }
}

export function toProductDTO(row: ProductRow): ProductDTO {
  const imagesFromJson = parseStringArray(row.images_json);
  const images =
    imagesFromJson.length > 0
      ? imagesFromJson
      : row.image_url
      ? [row.image_url]
      : [];

  return {
    id: Number(row.id),
    sellerId: row.seller_id !== null ? Number(row.seller_id) : null,
    title: row.title,
    slug: row.slug,
    description: row.description,
    shortDesc: row.short_desc,
    category: row.category || 'پوشاک',
    brand: row.brand || 'سایرا شاپ',
    sku: row.sku,
    price: Number(row.price || 0),
    oldPrice: Number(row.old_price || 0),
    salePrice: Number(row.sale_price || 0),
    lowStock: Number(row.low_stock ?? 3),
    isActive: Boolean(row.is_active),
    featured: Boolean(row.featured),
    isNew: Boolean(row.is_new),
    images,
    imageUrl: images[0] ?? null,
    sizes: parseStringArray(row.sizes_json),
    colors: parseColors(row.colors_json),
    material: row.material,
    weight: row.weight,
    dimensions: row.dimensions,
    origin: row.origin,
    care: row.care,
    features: row.features,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    keywords: row.keywords,
    imageAlt: row.image_alt,
    tags: row.tags,
    preparation: row.preparation,
    allowComments: Boolean(row.allow_comments ?? 1),
    showStock: Boolean(row.show_stock ?? 1),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/** تزریق skus و محاسبه‌ی totalStock/availableStock روی ProductDTO */
export function attachSkus(dto: ProductDTO, skus: SkuDTO[]): ProductDTO {
  const totalStock = skus.reduce((s, x) => s + x.stockQuantity, 0);
  const availableStock = skus.reduce((s, x) => s + x.availableQuantity, 0);
  return { ...dto, skus, totalStock, availableStock };
}