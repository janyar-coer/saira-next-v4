// src/modules/admin/stats.service.ts
import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';

export interface AdminStats {
  products: {
    total: number;
    active: number;
    lowStock: number;
  };
  orders: {
    total: number;
    pending: number;
    paid: number;
    shipped: number;
    delivered: number;
    needsReconciliation: number;
  };
  reservations: {
    active: number;
    expiredPaid: number;
  };
  users: {
    total: number;
    admins: number;
    customers: number;
  };
  revenue: {
    totalPaid: number;
    last30Days: number;
  };
}

export async function getAdminStats(): Promise<AdminStats> {
  const pool = getPool();

  // محصولات: تعداد کل/فعال + تعداد SKUهایی که موجودی قابل فروش ≤ low_stock است
  const [[products]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(is_active = 1), 0) AS active
    FROM products
  `);

  const [[lowStock]]: any = await pool.query(`
    SELECT COUNT(*) AS cnt
    FROM product_skus s
    INNER JOIN products p ON p.id = s.product_id
    WHERE s.is_active = 1
      AND p.is_active = 1
      AND (s.stock_quantity - s.reserved_quantity) <= p.low_stock
  `);

  const [[orders]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(status = 'pending'), 0) AS pending,
      COALESCE(SUM(status = 'paid'), 0) AS paid,
      COALESCE(SUM(status = 'shipped'), 0) AS shipped,
      COALESCE(SUM(status = 'delivered'), 0) AS delivered,
      COALESCE(SUM(needs_reconciliation = 1), 0) AS needsReconciliation
    FROM orders
  `);

  const [[reservations]]: any = await pool.query(`
    SELECT
      COALESCE(SUM(reservation_status = 'active'), 0) AS active,
      COALESCE(SUM(reservation_status = 'expired_paid'), 0) AS expiredPaid
    FROM orders
  `);

  const [[users]]: any = await pool.query(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(role = 'owner' OR role = 'admin'), 0) AS admins,
      COALESCE(SUM(role = 'customer'), 0) AS customers
    FROM users
  `);

  const [[revenue]]: any = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS totalPaid,
      COALESCE(SUM(CASE WHEN payment_status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END), 0) AS last30Days
    FROM orders
  `);

  return {
    products: {
      total: Number(products?.total ?? 0),
      active: Number(products?.active ?? 0),
      lowStock: Number(lowStock?.cnt ?? 0),
    },
    orders: {
      total: Number(orders?.total ?? 0),
      pending: Number(orders?.pending ?? 0),
      paid: Number(orders?.paid ?? 0),
      shipped: Number(orders?.shipped ?? 0),
      delivered: Number(orders?.delivered ?? 0),
      needsReconciliation: Number(orders?.needsReconciliation ?? 0),
    },
    reservations: {
      active: Number(reservations?.active ?? 0),
      expiredPaid: Number(reservations?.expiredPaid ?? 0),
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