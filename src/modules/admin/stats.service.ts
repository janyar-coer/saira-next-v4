// src/modules/admin/stats.service.ts
import { getPool } from '@/core/db/connection';

export interface AdminStats {
  products: { total: number; active: number; lowStock: number };
  orders: {
    total: number;
    pending: number;
    paid: number;
    shipped: number;
    delivered: number;
  };
  users: { total: number; admins: number; customers: number };
  revenue: { totalPaid: number; last30Days: number };
}

export async function getAdminStats(): Promise<AdminStats> {
  const pool = getPool();

  const [[products]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(is_active = 1), 0) AS active,
      COALESCE(SUM(is_active = 1 AND stock <= low_stock), 0) AS lowStock
    FROM products
  `);

  const [[orders]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(status = 'pending'), 0) AS pending,
      COALESCE(SUM(status = 'paid'), 0) AS paid,
      COALESCE(SUM(status = 'shipped'), 0) AS shipped,
      COALESCE(SUM(status = 'delivered'), 0) AS delivered
    FROM orders
  `);

  const [[users]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(role = 'admin'), 0) AS admins,
      COALESCE(SUM(role = 'customer'), 0) AS customers
    FROM users
  `);

  const [[revenue]]: any = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN status IN ('paid','processing','shipped','delivered') THEN total_amount ELSE 0 END), 0) AS totalPaid,
      COALESCE(SUM(CASE WHEN status IN ('paid','processing','shipped','delivered') AND paid_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END), 0) AS last30Days
    FROM orders
  `);

  return {
    products: {
      total: Number(products?.total ?? 0),
      active: Number(products?.active ?? 0),
      lowStock: Number(products?.lowStock ?? 0),
    },
    orders: {
      total: Number(orders?.total ?? 0),
      pending: Number(orders?.pending ?? 0),
      paid: Number(orders?.paid ?? 0),
      shipped: Number(orders?.shipped ?? 0),
      delivered: Number(orders?.delivered ?? 0),
    },
    users: {
      total: Number(users?.total ?? 0),
      admins: Number(users?.admins ?? 0),
      customers: Number(users?.customers ?? 0),
    },
    revenue: {
      totalPaid: Number(revenue?.totalPaid ?? 0),
      last30Days: Number(revenue?.last30Days ?? 0),
    },
  };
}