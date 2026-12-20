'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutGrid,
  Package,
  ShoppingBag,
  Users,
  Store,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Phone,
} from 'lucide-react';

interface UserDTO {
  id: number;
  phone: string;
  fullName: string | null;
  role: 'customer' | 'admin';
  isActive: boolean;
}

interface AdminStats {
  products: { total: number; active: number; lowStock: number };
  orders: { total: number; pending: number; paid: number; shipped: number; delivered: number };
  users: { total: number; admins: number; customers: number };
  revenue: { totalPaid: number; last30Days: number };
}

interface OrderDTO {
  id: number;
  orderCode: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  userId: number | null;
}

interface ProductDTO {
  id: number;
  title: string;
  slug: string;
  price: number;
  stock: number;
  isActive: boolean;
  sellerId: number | null;
}

interface SellerDTO {
  id: number;
  userId: number | null;
  shopName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

const faNum = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('fa-IR');

async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `خطا در درخواست (${res.status})`);
  }
  return (json.data ?? json) as T;
}

export default function SellerPanel() {
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<UserDTO | null>(null);
  const [page, setPage] = useState<'dashboard' | 'products' | 'orders' | 'sellers' | 'users'>('dashboard');

  // Login state
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Data state
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [sellers, setSellers] = useState<SellerDTO[]>([]);
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  // Check session
  useEffect(() => {
    api<{ user: UserDTO | null }>('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  const loadData = useCallback(async (activePage: typeof page, role: string) => {
    if (role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      if (activePage === 'dashboard') {
        const s = await api<AdminStats>('/api/admin/stats');
        setStats(s);
      } else if (activePage === 'products') {
        const r = await api<{ items: ProductDTO[] }>('/api/admin/products?includeInactive=true&limit=50');
        setProducts(r.items || []);
      } else if (activePage === 'orders') {
        const r = await api<{ items: OrderDTO[] }>('/api/admin/orders?limit=50');
        setOrders(r.items || []);
      } else if (activePage === 'sellers') {
        const r = await api<{ items: SellerDTO[] }>('/api/admin/sellers?limit=50');
        setSellers(r.items || []);
      } else if (activePage === 'users') {
        const r = await api<{ items: UserDTO[] }>('/api/admin/users?limit=50');
        setUsers(r.items || []);
      }
    } catch (e: any) {
      setError(e?.message || 'خطا در بارگذاری اطلاعات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadData(page, user.role);
    }
  }, [user, page, loadData]);

  async function sendOtp() {
    if (!/^09\d{9}$/.test(phone.trim())) {
      setAuthError('شماره موبایل ۱۱ رقمی معتبر وارد کنید');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const d = await api<{ challenge: string }>('/api/sms/send', {
        method: 'POST',
        body: JSON.stringify({ phone: phone.trim() }),
      });
      setChallenge(d.challenge);
      setOtpSent(true);
      showToast('کد تایید پیامک شد');
    } catch (e: any) {
      setAuthError(e?.message || 'خطا در ارسال پیامک');
    } finally {
      setAuthLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const d = await api<{ user: UserDTO }>('/api/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ phone: phone.trim(), code: code.trim(), challenge }),
      });
      setUser(d.user);
      setCode('');
      showToast('ورود موفق');
    } catch (e: any) {
      setAuthError(e?.message || 'کد تایید نامعتبر است');
    } finally {
      setAuthLoading(false);
    }
  }

  async function claimAdmin() {
    try {
      await api('/api/admin/claim', { method: 'POST' });
      showToast('دسترسی ادمین فعال شد');
      const me = await api<{ user: UserDTO }>('/api/auth/me');
      setUser(me.user);
    } catch (e: any) {
      showToast(e?.message || 'امکان ارتقا به ادمین وجود ندارد');
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    setOtpSent(false);
    setChallenge('');
    setPhone('');
    setCode('');
  }

  async function changeOrderStatus(orderId: number, status: string) {
    try {
      await api(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast('وضعیت سفارش بروزرسانی شد');
      loadData('orders', 'admin');
    } catch (e: any) {
      showToast(e?.message || 'خطا در تغییر وضعیت');
    }
  }

  async function changeSellerStatus(sellerId: number, status: 'approved' | 'rejected') {
    try {
      await api(`/api/admin/sellers/${sellerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast('وضعیت فروشنده تغییر کرد');
      loadData('sellers', 'admin');
    } catch (e: any) {
      showToast(e?.message || 'خطا در تغییر وضعیت فروشنده');
    }
  }

  // ---------- Render ----------
  if (checking) {
    return <div className="min-h-screen grid place-items-center text-xs text-gray-500">در حال بررسی نشست...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f7f4] p-4">
        <div className="w-full max-w-[420px] bg-white border border-[#e8ece7] rounded-2xl p-7 shadow-lg">
          <h1 className="text-lg font-extrabold text-center mb-1">ورود به پنل سایرا شاپ</h1>
          <p className="text-center text-[11px] text-gray-500 mb-6">با شماره موبایل خود وارد شوید</p>
          <form onSubmit={verifyOtp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">شماره موبایل</label>
              <div className="flex gap-2">
                <input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={11}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="09123456789"
                  className="flex-1 h-11 border rounded-xl px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={authLoading}
                  className="px-3 h-11 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" />
                  ارسال کد
                </button>
              </div>
            </div>
            {otpSent && (
              <div>
                <label className="block text-xs font-bold mb-1">کد ۵ رقمی</label>
                <input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={5}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="12345"
                  className="w-full h-11 border rounded-xl px-3 text-center font-bold tracking-widest"
                />
              </div>
            )}
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            {otpSent && (
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
              >
                {authLoading ? 'در حال تایید...' : 'ورود'}
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f7f4] p-4">
        <div className="w-full max-w-[420px] bg-white border rounded-2xl p-7 text-center">
          <ShieldCheck className="w-10 h-10 mx-auto text-[#304b3d] mb-3" />
          <h2 className="text-base font-extrabold mb-2">این حساب دسترسی ادمین ندارد</h2>
          <p className="text-xs text-gray-500 mb-5">
            اگر شما مدیر اصلی سایت هستید و هنوز ادمینی تعریف نشده، می‌توانید همین الان دسترسی ادمین را فعال کنید.
          </p>
          <button
            onClick={claimAdmin}
            className="w-full h-11 rounded-xl bg-[#304b3d] text-white text-xs font-bold mb-2"
          >
            فعال‌سازی ادمین اول
          </button>
          <button onClick={logout} className="w-full h-10 rounded-xl border text-xs font-bold">
            خروج
          </button>
        </div>
      </div>
    );
  }

  // Admin dashboard
  return (
    <div className="min-h-screen flex bg-[#f5f7f4] text-[#242b26]" dir="rtl">
      <aside className="w-[230px] bg-white border-l border-gray-200 p-4 flex flex-col">
        <div className="text-lg font-extrabold mb-1">سایرا شاپ</div>
        <div className="text-[11px] text-gray-500 mb-6">پنل مدیریت نسخه ۴</div>

        {[
          { key: 'dashboard', label: 'داشبورد', icon: LayoutGrid },
          { key: 'products', label: 'محصولات', icon: Package },
          { key: 'orders', label: 'سفارش‌ها', icon: ShoppingBag },
          { key: 'sellers', label: 'فروشندگان', icon: Store },
          { key: 'users', label: 'کاربران', icon: Users },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setPage(key as any)}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs mb-1 ${
              page === key ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}

        <div className="mt-auto pt-4 border-t">
          <div className="text-xs font-bold mb-1">{user.fullName || user.phone}</div>
          <div className="text-[10px] text-gray-500 mb-3">ادمین</div>
          <button
            onClick={logout}
            className="w-full py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold flex items-center justify-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            خروج
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-extrabold">
            {page === 'dashboard' && 'داشبورد'}
            {page === 'products' && 'مدیریت محصولات'}
            {page === 'orders' && 'مدیریت سفارش‌ها'}
            {page === 'sellers' && 'مدیریت فروشندگان'}
            {page === 'users' && 'مدیریت کاربران'}
          </h1>
          <button
            onClick={() => loadData(page, 'admin')}
            className="px-3 py-2 rounded-xl border bg-white text-xs flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            بروزرسانی
          </button>
        </div>

        {loading && <div className="text-xs text-gray-500 mb-4">در حال بارگذاری...</div>}
        {error && <div className="text-xs text-red-600 mb-4">{error}</div>}

        {page === 'dashboard' && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card title="کل محصولات" value={faNum(stats.products.total)} sub={`فعال: ${faNum(stats.products.active)}`} />
            <Card title="موجودی کم" value={faNum(stats.products.lowStock)} />
            <Card title="کل سفارش‌ها" value={faNum(stats.orders.total)} sub={`در انتظار پرداخت: ${faNum(stats.orders.pending)}`} />
            <Card title="درآمد ۳۰ روز اخیر" value={`${faNum(stats.revenue.last30Days)} تومان`} />
          </div>
        )}

        {page === 'products' && (
          <Table
            headers={['شناسه', 'عنوان', 'قیمت', 'موجودی', 'وضعیت']}
            rows={products.map((p) => [
              p.id,
              p.title,
              `${faNum(p.price)} تومان`,
              faNum(p.stock),
              p.isActive ? 'فعال' : 'غیرفعال',
            ])}
          />
        )}

        {page === 'orders' && (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="bg-white border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <strong>{o.orderCode}</strong>
                  <div className="text-[11px] text-gray-500 mt-1">
                    مبلغ: {faNum(o.totalAmount)} تومان · روش: {o.paymentMethod}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 rounded-full bg-gray-100">{o.status}</span>
                  <select
                    value={o.status}
                    onChange={(e) => changeOrderStatus(o.id, e.target.value)}
                    className="border rounded-lg px-2 py-1 text-xs"
                  >
                    <option value="pending">pending</option>
                    <option value="paid">paid</option>
                    <option value="processing">processing</option>
                    <option value="shipped">shipped</option>
                    <option value="delivered">delivered</option>
                    <option value="failed">failed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {page === 'sellers' && (
          <Table
            headers={['شناسه', 'نام فروشگاه', 'وضعیت', 'عملیات']}
            rows={sellers.map((s) => [
              s.id,
              s.shopName,
              s.status,
              <div key={s.id} className="flex gap-1">
                <button
                  onClick={() => changeSellerStatus(s.id, 'approved')}
                  className="px-2 py-1 rounded-lg bg-green-50 text-green-700 text-[11px] font-bold"
                >
                  تایید
                </button>
                <button
                  onClick={() => changeSellerStatus(s.id, 'rejected')}
                  className="px-2 py-1 rounded-lg bg-red-50 text-red-600 text-[11px] font-bold"
                >
                  رد
                </button>
              </div>,
            ])}
          />
        )}

        {page === 'users' && (
          <Table
            headers={['شناسه', 'موبایل', 'نام', 'نقش', 'وضعیت']}
            rows={users.map((u) => [
              u.id,
              u.phone,
              u.fullName || '-',
              u.role === 'admin' ? 'ادمین' : 'مشتری',
              u.isActive ? 'فعال' : 'غیرفعال',
            ])}
          />
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-black text-white text-xs px-4 py-2 rounded-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="bg-white border rounded-2xl p-4">
      <div className="text-[11px] text-gray-500">{title}</div>
      <div className="text-xl font-extrabold mt-2">{value}</div>
      {sub && <div className="text-[10px] text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="bg-white border rounded-2xl overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-gray-50 text-gray-500">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="p-3 text-right font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="p-6 text-center text-gray-400">
                داده‌ای یافت نشد
              </td>
            </tr>
          ) : (
            rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-t">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}