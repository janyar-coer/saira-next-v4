'use client';

import React, { useEffect, useState } from 'react';
import { Package, ShoppingBag, Users, AlertTriangle, Wallet, Clock } from 'lucide-react';

interface Stats {
  products: { total: number; active: number; lowStock: number };
  orders: {
    total: number;
    pending: number;
    paid: number;
    shipped: number;
    delivered: number;
    needsReconciliation: number;
  };
  reservations: { active: number; expiredPaid: number };
  users: { total: number; admins: number; customers: number };
  revenue: { totalPaid: number; last30Days: number };
}

const faNum = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('fa-IR');
const toman = (n: number) => `${faNum(n)} تومان`;

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/stats', {
          credentials: 'include',
          cache: 'no-store',
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || data?.ok === false) {
          setError(data?.error || 'خطا در دریافت آمار');
        } else {
          setStats(data?.data || data);
        }
      } catch {
        if (!cancelled) setError('خطا در ارتباط با سرور');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return <div className="text-center py-12 text-xs text-[#929991]">در حال بارگذاری آمار...</div>;
  }
  if (error) {
    return (
      <div className="bg-[#fff0ee] border border-[#f5c9c3] text-[#b85f54] rounded-2xl p-4 text-xs">
        {error}
      </div>
    );
  }
  if (!stats) return null;

  return (
    <div className="space-y-5">
      {stats.orders.needsReconciliation > 0 && (
        <div className="bg-[#fff5ea] border border-[#f5d9b8] rounded-2xl p-4 flex items-center gap-3 text-[#a77942]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div className="text-xs leading-relaxed">
            <strong>{faNum(stats.orders.needsReconciliation)} سفارش</strong> در وضعیت
            مغایرت (پرداخت موفق پس از انقضای رزرو) نیاز به بررسی دستی دارد.
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card
          icon={Package}
          title="محصولات"
          value={faNum(stats.products.total)}
          sub={`فعال: ${faNum(stats.products.active)}`}
        />
        <Card
          icon={AlertTriangle}
          title="موجودی کم"
          value={faNum(stats.products.lowStock)}
          sub="SKUهای زیر آستانه"
          tone="warn"
        />
        <Card
          icon={ShoppingBag}
          title="سفارش‌ها"
          value={faNum(stats.orders.total)}
          sub={`در انتظار: ${faNum(stats.orders.pending)} · پرداخت‌شده: ${faNum(stats.orders.paid)}`}
        />
        <Card
          icon={Users}
          title="کاربران"
          value={faNum(stats.users.total)}
          sub={`مشتری: ${faNum(stats.users.customers)} · مدیر: ${faNum(stats.users.admins)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold mb-4">
            <Wallet className="w-4 h-4 text-[#304b3d]" />
            <span>درآمد</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <Row label="کل درآمد (پرداخت‌شده)" value={toman(stats.revenue.totalPaid)} />
            <Row label="۳۰ روز اخیر" value={toman(stats.revenue.last30Days)} />
          </div>
        </div>

        <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold mb-4">
            <Clock className="w-4 h-4 text-[#304b3d]" />
            <span>وضعیت رزروها</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <Row label="رزروهای فعال" value={faNum(stats.reservations.active)} />
            <Row
              label="مغایرت (پرداخت پس از انقضا)"
              value={faNum(stats.reservations.expiredPaid)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({
  icon: Icon,
  title,
  value,
  sub,
  tone,
}: {
  icon: any;
  title: string;
  value: string;
  sub?: string;
  tone?: 'warn';
}) {
  const warn = tone === 'warn';
  return (
    <div className="bg-white border border-[#e8ece7] rounded-2xl p-4">
      <div className="flex items-center gap-2 text-[11px] text-[#929991]">
        <Icon className={`w-3.5 h-3.5 ${warn ? 'text-[#a77942]' : 'text-[#304b3d]'}`} />
        <span>{title}</span>
      </div>
      <div className={`text-2xl font-extrabold my-2 ${warn ? 'text-[#a77942]' : ''}`}>{value}</div>
      {sub && <div className="text-[10px] text-[#929991]">{sub}</div>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center border-b border-[#f0f2ee] pb-2 last:border-b-0 last:pb-0">
      <span className="text-[#929991]">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}