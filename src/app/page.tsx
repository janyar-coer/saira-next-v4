// src/app/page.tsx
import { getPool } from '@/lib/db';
import SairaStorefront from '@/components/SairaStorefront';

export const dynamic = 'force-dynamic';

function parseJsonArray(value: unknown): string[] {
  if (Array.isArray(value)) return value as string[];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export default async function HomePage() {
  let config: Record<string, any> = {};
  let products: any[] = [];

  try {
    const pool = getPool();

    const [cfgRows]: any = await pool.query(
      'SELECT config_key, config_value FROM store_config'
    );
    config = Object.fromEntries(
  (cfgRows || []).map((r: any) => {
    const v = r.config_value;
    let parsed: any = v;
    if (typeof v === 'string' && (v.trim().startsWith('[') || v.trim().startsWith('{'))) {
      try {
        parsed = JSON.parse(v);
      } catch {
        parsed = v;
      }
    }
    return [r.config_key, parsed];
  })
);

    const [prodRows]: any = await pool.query(
      'SELECT * FROM products WHERE is_active = 1 ORDER BY id DESC LIMIT 60'
    );

    products = (prodRows || []).map((r: any) => {
      const images = parseJsonArray(r.images_json);
      return {
        ...r,
        name: r.name ?? r.title,
        title: r.title ?? r.name,
        category: r.category || 'پوشاک',
        images,
        image_url:
          r.image_url || images[0] || '/uploads/pic/hero.webp',
        salePrice: Number(r.sale_price ?? r.salePrice ?? 0),
        old_price: Number(r.old_price ?? 0),
      };
    });
  } catch {
    // fallback به SairaStorefront
  }

  return (
    <SairaStorefront
      initialConfig={config}
      initialProducts={products}
    />
  );
}