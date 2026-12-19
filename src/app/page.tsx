import { getPool } from '@/lib/db';
import SairaStorefront from '@/components/SairaStorefront';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let config: any = {};
  let products: any[] = [];

  try {
    const pool = getPool();
    const [cfgRows]: any = await pool.query('SELECT * FROM `store_config` WHERE `id` = 1 LIMIT 1');
    if (cfgRows?.[0]) {
      config = cfgRows[0];
    }
    const [prodRows]: any = await pool.query(
      'SELECT * FROM `products` WHERE `is_active` = 1 ORDER BY `id` DESC LIMIT 60'
    );
    products = prodRows || [];
  } catch {
    // در صورت عدم دسترسی موقت به دیتابیس، کامپوننت از طریق /api/store تلاش مجدد می‌کند
  }

  return <SairaStorefront initialConfig={config} initialProducts={products} />;
}