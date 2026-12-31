'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutGrid, Package, ShoppingBag, Users, Store, Settings, BookOpen, LogOut, RefreshCw,
} from 'lucide-react';
import PanelLoginForm from './PanelLoginForm';
import AdminDashboard from './AdminDashboard';
import AdminSettingsModule from './AdminSettingsModule';
interface PanelUser {
  id: number;
  phone: string;
  fullName: string | null;
  role: 'owner' | 'admin' | 'operator' | 'seller' | 'customer';
}

type Tab = 'dashboard' | 'products' | 'orders' | 'sellers' | 'users' | 'settings' | 'magazine';

export default function AdminPanel() {
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<PanelUser | null>(null);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [reloadKey, setReloadKey] = useState(0);

  const loadSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/panel/auth/me', {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await res.json();
      setUser(data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  async function handleLogout() {
    try {
      await fetch('/api/panel/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setUser(null);
      setTab('dashboard');
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen grid place-items-center text-xs text-[#6e766e] bg-[#f5f7f4]">
        در حال بررسی نشست پنل...
      </div>
    );
  }

  if (!user) {
    return <PanelLoginForm onSuccess={loadSession} />;
  }

  if (!['owner', 'admin', 'operator'].includes(user.role)) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f7f4] p-4">
        <div className="w-full max-w-[400px] bg-white border border-[#e8ece7] rounded-2xl p-7 text-center">
          <h1 className="text-lg font-extrabold mb-2">دسترسی پنل ندارید</h1>
          <p className="text-xs text-[#929991] mb-5">
            حساب شما با نقش «{roleLabel(user.role)}» ثبت شده و به پنل مدیریت دسترسی ندارد.
          </p>
          <button
            onClick={handleLogout}
            className="h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
          >
            خروج و ورود با حساب دیگر
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user.role === 'owner';
  const isAdmin = user.role === 'owner' || user.role === 'admin';

  const tabs: Array<{ id: Tab; label: string; icon: any; visible: boolean }> = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutGrid, visible: true },
    { id: 'products', label: 'محصولات', icon: Package, visible: true },
    { id: 'orders', label: 'سفارش‌ها', icon: ShoppingBag, visible: true },
    { id: 'sellers', label: 'فروشندگان', icon: Store, visible: isAdmin },
    { id: 'users', label: 'کاربران', icon: Users, visible: isOwner },
    { id: 'magazine', label: 'مجله', icon: BookOpen, visible: isAdmin },
    { id: 'settings', label: 'تنظیمات', icon: Settings, visible: isAdmin },
  ];

  return (
    <div className="min-h-screen flex bg-[#f5f7f4] text-[#242b26]" dir="rtl">
      <aside className="w-[240px] bg-white border-l border-[#e8ece7] p-4 flex flex-col shrink-0">
        <div className="text-lg font-extrabold mb-1">سایرا شاپ</div>
        <div className="text-[11px] text-[#929991] mb-6">پنل مدیریت نسخه ۴</div>

        <div className="space-y-1">
          {tabs
            .filter((t) => t.visible)
            .map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition ${
                  tab === id
                    ? 'bg-[#eaf0eb] text-[#304b3d] font-bold'
                    : 'text-[#6e766e] hover:bg-[#f5f7f4]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
        </div>

        <div className="mt-auto pt-4 border-t border-[#e8ece7]">
          <div className="text-xs font-bold mb-1 truncate">
            {user.fullName || user.phone}
          </div>
          <div className="text-[10px] text-[#929991] mb-3">{roleLabel(user.role)}</div>
          <button
            onClick={handleLogout}
            className="w-full py-2 rounded-xl bg-[#fff0ee] text-[#b85f54] text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 max-w-[1400px]">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-extrabold">
            {tabs.find((t) => t.id === tab)?.label}
          </h1>
          <button
            onClick={() => {
              setReloadKey((k) => k + 1);
              loadSession();
            }}
            className="px-3 py-2 rounded-xl border border-[#e8ece7] bg-white text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>بروزرسانی</span>
          </button>
        </div>

        {tab === 'dashboard' && <AdminDashboard key={reloadKey} />}
{tab === 'settings' && <AdminSettingsModule />}
{tab !== 'dashboard' && tab !== 'settings' && (
  <Placeholder label={tabs.find((t) => t.id === tab)?.label || ''} />
)}
      </main>
    </div>
  );
}

function roleLabel(r: string): string {
  if (r === 'owner') return 'مدیر اصلی';
  if (r === 'admin') return 'مدیر';
  if (r === 'operator') return 'اپراتور';
  if (r === 'seller') return 'فروشنده';
  return 'مشتری';
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="bg-white border border-[#e8ece7] rounded-2xl p-10 text-center">
      <div className="text-2xl mb-2">🚧</div>
      <div className="text-sm font-bold mb-1">ماژول «{label}» به‌زودی</div>
      <p className="text-xs text-[#929991]">
        این بخش در مرحله‌های بعدی (۸.۲ تا ۸.۶) پیاده‌سازی می‌شود.
      </p>
    </div>
  );
}