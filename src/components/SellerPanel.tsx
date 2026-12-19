'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  Edit3,
  Eye,
  LayoutGrid,
  LogOut,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { PanelRole } from '@/lib/panel-auth';
import AdminMagazineModule from '@/components/AdminMagazineModule';

interface SellerProduct {
  id: number;
  name: string;
  category: string;
  brand: string;
  sku: string;
  status: 'active' | 'draft';
  shortDesc: string;
  description: string;
  images: string[];
  price: number;
  salePrice: number;
  stock: number;
  lowStock: number;
  unlimited: boolean;
  featured: boolean;
  isNew: boolean;
  sizes: string[];
  colors: string[];
  material: string;
  weight: string;
  dimensions: string;
  origin: string;
  care: string;
  features: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  keywords: string;
  imageAlt: string;
  tags: string;
  preparation: string;
  allowComments: boolean;
  showStock: boolean;
}

interface ActivePanelUser {
  id: number;
  username: string;
  display_name: string;
  phone: string;
  role: PanelRole;
}

const emptyForm = (): Omit<SellerProduct, 'id'> => ({
  name: '',
  category: '',
  brand: 'سایرا شاپ',
  sku: '',
  status: 'active',
  shortDesc: '',
  description: '',
  images: [],
  price: 0,
  salePrice: 0,
  stock: 1,
  lowStock: 3,
  unlimited: false,
  featured: false,
  isNew: false,
  sizes: [],
  colors: [],
  material: '',
  weight: '',
  dimensions: '',
  origin: '',
  care: '',
  features: '',
  seoTitle: '',
  seoDescription: '',
  slug: '',
  keywords: '',
  imageAlt: '',
  tags: '',
  preparation: '',
  allowComments: true,
  showStock: true,
});

const faNum = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('fa-IR');
const roleLabel = (r: PanelRole) =>
  r === 'owner' ? 'مدیر اصلی' : r === 'seller' ? 'فروشنده' : 'اپراتور';

function handleImgFallback(
  e: React.SyntheticEvent<HTMLImageElement>,
  fallback = '/uploads/pic/logo.webp'
) {
  const img = e.currentTarget;
  if (img.dataset.fb === '1') return;
  img.dataset.fb = '1';
  img.src = fallback;
}

export default function SellerPanel() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState<ActivePanelUser | null>(null);

  const [loginMode, setLoginMode] = useState<'password' | 'otp'>('password');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginOtpCode, setLoginOtpCode] = useState('');
  const [otpChallenge, setOtpChallenge] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [page, setPage] = useState<
    'dashboard' | 'products' | 'add' | 'orders' | 'users' | 'magazine' | 'account'
  >('dashboard');
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [teamUsers, setTeamUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<SellerProduct, 'id'>>(emptyForm);
  const [slugManual, setSlugManual] = useState(false);
  const [sizeInput, setSizeInput] = useState('');
  const [colorInput, setColorInput] = useState('');

  const [searchQ, setSearchQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [newUserForm, setNewUserForm] = useState({
    username: '',
    display_name: '',
    phone: '',
    password: '',
    role: 'seller' as 'seller' | 'operator',
  });

  const [selfForm, setSelfForm] = useState({
    username: '',
    display_name: '',
    phone: '',
    currentPassword: '',
    newPassword: '',
  });

  const [toast, setToast] = useState('');
  const toastRef = useRef<any>(null);

  function showToast(msg: string) {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(''), 3000);
  }

  useEffect(() => {
    fetch('/api/panel/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && data?.user) {
          setCurrentUser(data.user);
          setSelfForm({
            username: data.user.username || '',
            display_name: data.user.display_name || '',
            phone: data.user.phone || '',
            currentPassword: '',
            newPassword: '',
          });
        }
      })
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  async function loadPanelData(userObj: ActivePanelUser) {
    setLoading(true);
    try {
      const [prodRes, storeRes] = await Promise.all([
        fetch('/api/seller/products', { cache: 'no-store' }),
        fetch('/api/store', { cache: 'no-store' }),
      ]);
      const prodData = await prodRes.json();
      if (prodRes.ok && Array.isArray(prodData.products)) {
        setProducts(prodData.products);
      }
      const storeData = await storeRes.json();
      if (Array.isArray(storeData.orders)) {
        setOrders(storeData.orders);
      }

      if (userObj.role === 'owner') {
        const usersRes = await fetch('/api/panel/users', { cache: 'no-store' });
        const usersData = await usersRes.json();
        if (usersRes.ok && usersData.ok) {
          setTeamUsers(usersData.users || []);
          setAuditLogs(usersData.logs || []);
        }
      }
    } catch {
      showToast('خطا در دریافت اطلاعات پنل');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (currentUser) {
      loadPanelData(currentUser);
    }
  }, [currentUser?.id, currentUser?.role]);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/panel/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'password',
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || 'خطا در ورود');
      } else {
        setCurrentUser(data.user);
        setSelfForm({
          username: data.user.username || '',
          display_name: data.user.display_name || '',
          phone: data.user.phone || '',
          currentPassword: '',
          newPassword: '',
        });
        showToast(`خوش آمدید، ${data.user.display_name || data.user.username}`);
      }
    } catch {
      setAuthError('خطا در ارتباط با سرور');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSendPanelOtp() {
    const clean = loginPhone.trim();
    if (!/^09\d{9}$/.test(clean)) {
      setAuthError('شماره موبایل ۱۱ رقمی معتبر وارد کنید');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: clean }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || 'خطا در ارسال پیامک');
      } else {
        setOtpChallenge(data.challenge || '');
        setOtpSent(true);
        showToast('کد تایید ۵ رقمی پیامک شد');
      }
    } catch {
      setAuthError('خطا در ارسال پیامک');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyPanelOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/panel/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'otp',
          phone: loginPhone.trim(),
          code: loginOtpCode.trim(),
          challenge: otpChallenge,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || 'کد تایید نامعتبر است');
      } else {
        setCurrentUser(data.user);
        setSelfForm({
          username: data.user.username || '',
          display_name: data.user.display_name || '',
          phone: data.user.phone || '',
          currentPassword: '',
          newPassword: '',
        });
        showToast('ورود با کد پیامکی انجام شد');
      }
    } catch {
      setAuthError('خطا در تایید کد');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/panel/auth', { method: 'DELETE' });
    setCurrentUser(null);
    setLoginPassword('');
    setLoginOtpCode('');
    setOtpSent(false);
    showToast('از پنل خارج شدید');
  }

  const canEditProducts = currentUser?.role === 'owner' || currentUser?.role === 'seller';
  const isOwnerUser = currentUser?.role === 'owner';

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.status === 'active').length;
    const draft = products.filter((p) => p.status === 'draft').length;
    const low = products.filter((p) => !p.unlimited && p.stock <= p.lowStock).length;
    return { total, active, draft, low };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
      const matchS = !statusFilter || p.status === statusFilter;
      const matchC = !categoryFilter || p.category === categoryFilter;
      return matchQ && matchS && matchC;
    });
  }, [products, searchQ, statusFilter, categoryFilter]);

  function openNewProduct() {
    if (!canEditProducts) {
      showToast('نقش اپراتور مجوز افزودن محصول ندارد');
      return;
    }
    setEditingId(null);
    setForm(emptyForm());
    setSlugManual(false);
    setSizeInput('');
    setColorInput('');
    setPage('add');
  }

  function startEditProduct(p: SellerProduct) {
    if (!canEditProducts) {
      showToast('نقش اپراتور مجوز ویرایش محصول ندارد');
      return;
    }
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      brand: p.brand || 'سایرا شاپ',
      sku: p.sku,
      status: p.status,
      shortDesc: p.shortDesc,
      description: p.description,
      images: [...(p.images || [])],
      price: p.price,
      salePrice: p.salePrice,
      stock: p.stock,
      lowStock: p.lowStock,
      unlimited: p.unlimited,
      featured: p.featured,
      isNew: p.isNew,
      sizes: [...(p.sizes || [])],
      colors: [...(p.colors || [])],
      material: p.material,
      weight: p.weight,
      dimensions: p.dimensions,
      origin: p.origin,
      care: p.care,
      features: p.features,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      slug: p.slug,
      keywords: p.keywords,
      imageAlt: p.imageAlt,
      tags: p.tags,
      preparation: p.preparation,
      allowComments: p.allowComments,
      showStock: p.showStock,
    });
    setSlugManual(true);
    setPage('add');
  }

  async function handleRemoveProduct(id: number) {
    if (!canEditProducts) {
      showToast('مجوز حذف محصول ندارید');
      return;
    }
    if (!confirm('از حذف این محصول مطمئن هستید؟')) return;
    const res = await fetch(`/api/seller/products?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.ok) {
      setProducts((prev) => prev.filter((x) => x.id !== id));
      showToast('محصول حذف شد');
    } else {
      showToast(data.error || 'خطا در حذف محصول');
    }
  }

  async function handleImageFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/seller/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok && data.ok && data.url) {
          setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
        } else {
          showToast(data.error || 'خطا در آپلود تصویر');
        }
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function addChip(kind: 'size' | 'color') {
    const val = (kind === 'size' ? sizeInput : colorInput).trim();
    if (!val) return;
    if (kind === 'size') {
      if (!form.sizes.includes(val)) {
        setForm((prev) => ({ ...prev, sizes: [...prev.sizes, val] }));
      }
      setSizeInput('');
    } else {
      if (!form.colors.includes(val)) {
        setForm((prev) => ({ ...prev, colors: [...prev.colors, val] }));
      }
      setColorInput('');
    }
  }

  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!canEditProducts) {
      showToast('مجوز ثبت محصول ندارید');
      return;
    }
    if (!form.name.trim() || !form.category || Number(form.price) <= 0) {
      showToast('نام، دسته‌بندی و قیمت معتبر را وارد کنید');
      return;
    }
    setSaving(true);
    try {
      const method = editingId ? 'PUT' : 'POST';
      const payload = editingId ? { ...form, id: editingId } : form;
      const res = await fetch('/api/seller/products', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'خطا در ذخیره محصول');
      } else {
        showToast(editingId ? 'محصول ویرایش شد' : 'محصول جدید در دیتابیس ثبت شد');
        if (currentUser) await loadPanelData(currentUser);
        setForm(emptyForm());
        setEditingId(null);
        setPage('products');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateTeamUser(e: React.FormEvent) {
    e.preventDefault();
    if (!isOwnerUser) return;
    setSaving(true);
    try {
      const res = await fetch('/api/panel/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserForm),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'خطا در ایجاد حساب');
      } else {
        showToast(`حساب ${data.user.role === 'seller' ? 'فروشنده' : 'اپراتور'} ساخته شد`);
        setNewUserForm({
          username: '',
          display_name: '',
          phone: '',
          password: '',
          role: 'seller',
        });
        if (currentUser) await loadPanelData(currentUser);
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserActive(u: any) {
    if (!isOwnerUser || u.role === 'owner') return;
    const res = await fetch('/api/panel/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, is_active: u.is_active ? 0 : 1 }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      showToast(u.is_active ? 'حساب کاربر غیرفعال شد' : 'حساب کاربر فعال شد');
      if (currentUser) await loadPanelData(currentUser);
    } else {
      showToast(data.error || 'خطا در تغییر وضعیت کاربر');
    }
  }

  async function deleteTeamUser(id: number) {
    if (!isOwnerUser) return;
    if (!confirm('این کاربر حذف شود؟')) return;
    const res = await fetch(`/api/panel/users?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.ok) {
      showToast('کاربر حذف شد');
      if (currentUser) await loadPanelData(currentUser);
    } else {
      showToast(data.error || 'خطا در حذف کاربر');
    }
  }

  async function handleSaveSelfProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/panel/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selfUpdate: true,
          username: selfForm.username.trim(),
          display_name: selfForm.display_name.trim(),
          phone: selfForm.phone.trim(),
          currentPassword: selfForm.currentPassword,
          newPassword: selfForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'خطا در بروزرسانی مشخصات');
      } else {
        setCurrentUser((prev) => (prev ? { ...prev, ...data.user } : prev));
        setSelfForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
        showToast('مشخصات و رمز عبور شما با موفقیت ذخیره شد');
      }
    } finally {
      setSaving(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f7f4] text-xs text-[#6e766e]">
        در حال بررسی نشست امن پنل سایرا شاپ...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f7f4] p-4">
        <div className="w-full max-w-[430px] bg-white border border-[#e8ece7] rounded-[20px] p-7 shadow-lg">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <img
              src="/uploads/pic/logo.webp"
              alt="سایرا شاپ"
              onError={(e) => handleImgFallback(e)}
              className="w-9 h-9 rounded-xl object-contain border border-[#e8ece7]"
            />
            <span className="text-xl font-extrabold text-[#242b26]">سایرا شاپ · SAIRA</span>
          </div>
          <p className="text-center text-[11px] text-[#929991] mb-6">
            ورود به پنل مدیریت و فروشندگان (مدیر اصلی، فروشنده و اپراتور)
          </p>

          <div className="grid grid-cols-2 gap-2 bg-[#f5f7f4] p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setLoginMode('password');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                loginMode === 'password' ? 'bg-[#304b3d] text-white' : 'text-[#6e766e]'
              }`}
            >
              نام کاربری و رمز عبور
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('otp');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                loginMode === 'otp' ? 'bg-[#304b3d] text-white' : 'text-[#6e766e]'
              }`}
            >
              کد تایید پیامکی
            </button>
          </div>

          {loginMode === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1.5">نام کاربری یا شماره موبایل</label>
                <input
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="نام کاربری خود را وارد کنید"
                  className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">رمز عبور</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="رمز عبور"
                  className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                />
              </div>
              {authError && <p className="text-xs text-[#b85f54]">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold disabled:opacity-50"
              >
                {authLoading ? 'در حال ورود...' : 'ورود به پنل'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPanelOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1.5">شماره موبایل ثبت‌شده در پنل</label>
                <div className="flex gap-2">
                  <input
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={11}
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="09123456789"
                    className="flex-1 h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                  />
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={handleSendPanelOtp}
                    className="px-3.5 h-11 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold whitespace-nowrap inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>ارسال کد</span>
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-xs font-bold mb-1.5">کد ۵ رقمی پیامک‌شده</label>
                  <input
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={5}
                    value={loginOtpCode}
                    onChange={(e) => setLoginOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="12345"
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-center text-base font-bold tracking-widest outline-none focus:border-[#304b3d]"
                  />
                </div>
              )}

              {authError && <p className="text-xs text-[#b85f54]">{authError}</p>}

              {otpSent && (
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-11 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold disabled:opacity-50"
                >
                  {authLoading ? 'در حال تایید...' : 'تایید کد و ورود'}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const pageTitles: Record<typeof page, string> = {
    dashboard: 'داشبورد مدیریت سایرا شاپ',
    products: 'مدیریت محصولات',
    add: editingId ? 'ویرایش محصول' : 'افزودن محصول جدید',
    orders: 'مدیریت سفارش‌ها',
    users: 'مدیریت فروشندگان و اپراتورها',
    magazine: 'مدیریت مجله سایرا',
    account: 'حساب و امنیت من',
  };

  return (
    <div className="min-h-screen flex bg-[#f5f7f4] text-[#242b26]">
      <div className="md:hidden fixed top-0 inset-x-0 z-20 flex justify-between items-center px-4 py-3 bg-white border-b border-[#e8ece7]">
        <strong className="text-sm font-extrabold">
          سایرا شاپ <span className="text-[#8ba08e] text-xs">({roleLabel(currentUser.role)})</span>
        </strong>
        <button onClick={handleLogout} className="text-[11px] text-[#b85f54] font-bold inline-flex items-center gap-1">
          <LogOut className="w-3.5 h-3.5" />
          <span>خروج</span>
        </button>
      </div>

      <aside className="hidden md:flex w-[245px] bg-white border-l border-[#e8ece7] py-6 px-4 fixed right-0 top-0 bottom-0 flex-col z-10">
        <div className="text-lg font-extrabold mx-2.5 mb-1">
          سایرا شاپ <span className="text-[#8ba08e]">.</span>
        </div>
        <div className="text-[11px] text-[#929991] mx-2.5 mb-6">
          پنل یکپارچه · {roleLabel(currentUser.role)}
        </div>

        <div className="text-[10px] text-[#a1a69f] mx-3 mb-2">مدیریت اصلی</div>
        <button
          onClick={() => setPage('dashboard')}
          className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
            page === 'dashboard' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>داشبورد</span>
        </button>

        <button
          onClick={() => setPage('products')}
          className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
            page === 'products' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>مدیریت محصولات</span>
        </button>

        {canEditProducts && (
          <button
            onClick={openNewProduct}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
              page === 'add' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>افزودن محصول جدید</span>
          </button>
        )}

        <div className="text-[10px] text-[#a1a69f] mx-3 mt-4 mb-2">فروش و تیم</div>
        <button
          onClick={() => setPage('orders')}
          className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
            page === 'orders' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>سفارش‌ها</span>
        </button>

        {isOwnerUser && (
          <button
            onClick={() => setPage('users')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
              page === 'users' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>مدیریت فروشندگان</span>
          </button>
        )}

        {isOwnerUser && (
          <button
            onClick={() => setPage('magazine')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
              page === 'magazine'
                ? 'bg-[#eaf0eb] text-[#304b3d] font-bold'
                : 'text-[#6e766e] hover:bg-[#f5f7f4]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>مدیریت مجله سایرا</span>
          </button>
        )}

        <button
          onClick={() => setPage('account')}
          className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-right text-xs my-0.5 transition ${
            page === 'account' ? 'bg-[#eaf0eb] text-[#304b3d] font-bold' : 'text-[#6e766e] hover:bg-[#f5f7f4]'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>تغییر رمز و مشخصات</span>
        </button>

        <div className="mt-auto border-t border-[#e8ece7] pt-4 px-2 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#eaf0eb] text-[#304b3d] grid place-items-center font-extrabold text-sm">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <strong className="text-xs block truncate">
                {currentUser.display_name || currentUser.username}
              </strong>
              <small className="text-[10px] text-[#929991]">{roleLabel(currentUser.role)}</small>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 rounded-lg bg-[#fff0ee] text-[#b85f54] text-[11px] font-bold inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج از حساب</span>
          </button>
        </div>
      </aside>

      <main className="w-full md:mr-[245px] md:w-[calc(100%-245px)] max-w-[1600px] pt-16 md:pt-7 px-4 md:px-7 pb-24 md:pb-10">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-7">
          <div>
            <h1 className="text-lg md:text-xl font-extrabold m-0">{pageTitles[page]}</h1>
            <p className="text-[11px] text-[#929991] mt-1">
              کاربر فعال: {currentUser.username} ({roleLabel(currentUser.role)})
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage('products')}
              className="border border-[#e8ece7] bg-white rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              فهرست محصولات
            </button>
            {canEditProducts && (
              <button
                onClick={openNewProduct}
                className="rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>محصول جدید</span>
              </button>
            )}
          </div>
        </div>

        {page === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              <div className="bg-white border border-[#e8ece7] rounded-2xl p-4">
                <div className="text-[11px] text-[#929991]">کل محصولات</div>
                <div className="text-2xl font-extrabold my-2">{faNum(stats.total)}</div>
                <div className="text-[10px] text-[#304b3d]">ثبت‌شده در MySQL</div>
              </div>
              <div className="bg-white border border-[#e8ece7] rounded-2xl p-4">
                <div className="text-[11px] text-[#929991]">محصولات فعال</div>
                <div className="text-2xl font-extrabold my-2">{faNum(stats.active)}</div>
                <div className="text-[10px] text-[#304b3d]">قابل نمایش در فروشگاه</div>
              </div>
              <div className="bg-white border border-[#e8ece7] rounded-2xl p-4">
                <div className="text-[11px] text-[#929991]">موجودی کم</div>
                <div className="text-2xl font-extrabold my-2">{faNum(stats.low)}</div>
                <div className="text-[10px] text-[#b8874e]">نیازمند بررسی موجودی</div>
              </div>
              <div className="bg-white border border-[#e8ece7] rounded-2xl p-4">
                <div className="text-[11px] text-[#929991]">پیش‌نویس‌ها</div>
                <div className="text-2xl font-extrabold my-2">{faNum(stats.draft)}</div>
                <div className="text-[10px] text-[#929991]">منتشرنشده</div>
              </div>
            </div>

            <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-bold m-0">آخرین محصولات ثبت‌شده</h2>
                <button
                  onClick={() => setPage('products')}
                  className="rounded-xl bg-[#eaf0eb] text-[#304b3d] px-3.5 py-2 text-xs font-bold"
                >
                  همه محصولات
                </button>
              </div>
              {loading ? (
                <div className="text-center py-8 text-xs text-[#929991]">در حال بارگذاری...</div>
              ) : products.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#929991]">هنوز محصولی ثبت نشده است.</div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {products.slice(0, 6).map((p) => (
                    <div key={p.id} className="border border-[#e8ece7] rounded-xl overflow-hidden bg-white">
                      <img
                        src={p.images?.[0] || '/uploads/pic/hero.webp'}
                        alt={p.imageAlt || p.name}
                        onError={(e) => handleImgFallback(e, '/uploads/pic/hero.webp')}
                        className="w-full h-36 md:h-40 object-cover bg-[#f0f1ed]"
                      />
                      <div className="p-3">
                        <h3 className="text-xs font-bold mb-1 line-clamp-1">{p.name}</h3>
                        <p className="text-[10px] text-[#929991] mb-2">
                          {p.category} · موجودی {p.unlimited ? 'نامحدود' : faNum(p.stock)}
                        </p>
                        <div className="text-xs font-extrabold">
                          {faNum(p.salePrice || p.price)} تومان
                        </div>
                        {canEditProducts && (
                          <button
                            onClick={() => startEditProduct(p)}
                            className="w-full mt-3 py-2 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-[11px] font-bold inline-flex items-center justify-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>ویرایش</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {page === 'products' && (
          <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
            <div className="flex flex-wrap gap-2.5 mb-4">
              <div className="relative flex-1 min-w-[200px] max-w-[260px]">
                <Search className="w-4 h-4 text-[#929991] absolute right-3 top-3" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="جستجوی نام یا کد محصول..."
                  className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl pr-9 pl-3 py-2.5 text-xs outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="max-w-[180px] border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 py-2.5 text-xs outline-none"
              >
                <option value="">همه وضعیت‌ها</option>
                <option value="active">فعال</option>
                <option value="draft">پیش‌نویس</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="max-w-[200px] border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 py-2.5 text-xs outline-none"
              >
                <option value="">همه دسته‌بندی‌ها</option>
                <option value="زنانه">زنانه</option>
                <option value="مردانه">مردانه</option>
                <option value="بچه‌گانه">بچه‌گانه</option>
                <option value="کیف و کفش">کیف و کفش</option>
                <option value="ورزشی">ورزشی</option>
                <option value="پوشاک">پوشاک</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[650px] text-right">
                <thead>
                  <tr className="border-b border-[#e8ece7] bg-[#fafbf9] text-[11px] text-[#929991]">
                    <th className="py-3 px-2.5 font-medium">محصول</th>
                    <th className="py-3 px-2.5 font-medium">دسته‌بندی</th>
                    <th className="py-3 px-2.5 font-medium">قیمت</th>
                    <th className="py-3 px-2.5 font-medium">موجودی</th>
                    <th className="py-3 px-2.5 font-medium">وضعیت</th>
                    <th className="py-3 px-2.5 font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-xs text-[#929991]">
                        محصولی یافت نشد.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id} className="border-b border-[#e8ece7] text-xs">
                        <td className="py-3 px-2.5 flex items-center gap-2.5">
                          <img
                            src={p.images?.[0] || '/uploads/pic/hero.webp'}
                            alt={p.name}
                            onError={(e) => handleImgFallback(e, '/uploads/pic/hero.webp')}
                            className="w-11 h-11 rounded-lg object-cover shrink-0"
                          />
                          <div>
                            <div className="font-bold">{p.name}</div>
                            <small className="text-[10px] text-[#929991]">{p.sku}</small>
                          </div>
                        </td>
                        <td className="py-3 px-2.5">{p.category}</td>
                        <td className="py-3 px-2.5 font-bold">{faNum(p.salePrice || p.price)} تومان</td>
                        <td className="py-3 px-2.5">{p.unlimited ? 'نامحدود' : faNum(p.stock)}</td>
                        <td className="py-3 px-2.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              p.status === 'draft'
                                ? 'bg-[#fff1e5] text-[#a77942]'
                                : 'bg-[#eaf0eb] text-[#304b3d]'
                            }`}
                          >
                            {p.status === 'active' ? 'فعال' : 'پیش‌نویس'}
                          </span>
                        </td>
                        <td className="py-3 px-2.5">
                          {canEditProducts ? (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => startEditProduct(p)}
                                className="px-3 py-1.5 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>ویرایش</span>
                              </button>
                              <button
                                onClick={() => handleRemoveProduct(p.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#fff0ee] text-[#b85f54] text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#929991]">
                              <Eye className="w-3.5 h-3.5" />
                              <span>فقط مشاهده</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {page === 'add' && canEditProducts && (
          <form onSubmit={handleSubmitProduct}>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)] gap-4 items-start">
              <div className="space-y-4">
                <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
                  <h2 className="text-xs font-extrabold mb-4">۱. اطلاعات اصلی محصول</h2>
                  <div className="mb-3.5">
                    <label className="block text-[11px] font-bold mb-1.5">نام محصول *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          name: val,
                          slug: !slugManual
                            ? val
                                .trim()
                                .toLowerCase()
                                .replace(/[^\w\s-]/g, '')
                                .replace(/\s+/g, '-')
                            : prev.slug,
                        }));
                      }}
                      className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">دسته‌بندی *</label>
                      <select
                        required
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 py-2.5 text-xs outline-none"
                      >
                        <option value="">انتخاب دسته</option>
                        <option value="زنانه">زنانه</option>
                        <option value="مردانه">مردانه</option>
                        <option value="بچه‌گانه">بچه‌گانه</option>
                        <option value="کیف و کفش">کیف و کفش</option>
                        <option value="ورزشی">ورزشی</option>
                        <option value="پوشاک">پوشاک</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">کد محصول (SKU)</label>
                      <input
                        value={form.sku}
                        onChange={(e) => setForm({ ...form, sku: e.target.value })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2.5 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">وضعیت انتشار</label>
                      <select
                        value={form.status}
                        onChange={(e) =>
                          setForm({ ...form, status: e.target.value as 'active' | 'draft' })
                        }
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 py-2.5 text-xs outline-none"
                      >
                        <option value="active">فعال و منتشرشده</option>
                        <option value="draft">پیش‌نویس</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">برند</label>
                      <input
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div className="mt-3.5">
                    <label className="block text-[11px] font-bold mb-1.5">توضیحات کامل *</label>
                    <textarea
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full min-h-[90px] border border-[#e8ece7] bg-[#fcfcfa] rounded-xl p-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
                  <h2 className="text-xs font-extrabold mb-4">۲. تصاویر محصول</h2>
                  <label className="block border-[1.5px] border-dashed border-[#cbd4cb] rounded-2xl p-5 text-center bg-[#fafcf9] cursor-pointer">
                    <Upload className="w-6 h-6 text-[#304b3d] mx-auto mb-1.5" />
                    <strong className="text-xs block mb-1">
                      {uploading ? 'در حال آپلود...' : 'انتخاب تصاویر محصول (JPG / PNG / WEBP)'}
                    </strong>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageFiles}
                      className="hidden"
                    />
                  </label>
                  {form.images.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-3">
                      {form.images.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-xl overflow-hidden bg-[#eee]">
                          <img
                            src={img}
                            alt="تصویر"
                            onError={(e) => handleImgFallback(e)}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-white text-[#b85f54] grid place-items-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
                  <h2 className="text-xs font-extrabold mb-4">۳. قیمت، موجودی و تنوع</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">قیمت اصلی (تومان) *</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">قیمت تخفیف (تومان)</label>
                      <input
                        type="number"
                        min={0}
                        value={form.salePrice}
                        onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">موجودی *</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={form.stock}
                        onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1.5">حد هشدار موجودی</label>
                      <input
                        type="number"
                        min={0}
                        value={form.lowStock}
                        onChange={(e) => setForm({ ...form, lowStock: Number(e.target.value) })}
                        className="w-full border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">سایزها</label>
                      <div className="flex gap-2">
                        <input
                          value={sizeInput}
                          onChange={(e) => setSizeInput(e.target.value)}
                          placeholder="مثلاً L یا 40"
                          className="flex-1 border border-[#e8ece7] rounded-xl px-3 py-2 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addChip('size')}
                          className="px-3 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {form.sizes.map((s, i) => (
                          <span key={i} className="bg-[#f2f4f0] px-2.5 py-1 rounded-full text-[11px]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1">رنگ‌ها</label>
                      <div className="flex gap-2">
                        <input
                          value={colorInput}
                          onChange={(e) => setColorInput(e.target.value)}
                          placeholder="مثلاً مشکی"
                          className="flex-1 border border-[#e8ece7] rounded-xl px-3 py-2 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addChip('color')}
                          className="px-3 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {form.colors.map((c, i) => (
                          <span key={i} className="bg-[#f2f4f0] px-2.5 py-1 rounded-full text-[11px]">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#e8ece7] rounded-2xl p-5 space-y-3">
                <h2 className="text-xs font-extrabold">۴. سئو و انتشار</h2>
                <div>
                  <label className="block text-[11px] font-bold mb-1">عنوان سئو (Meta Title)</label>
                  <input
                    value={form.seoTitle}
                    onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                    className="w-full border border-[#e8ece7] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">توضیحات متا</label>
                  <textarea
                    value={form.seoDescription}
                    onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                    className="w-full min-h-[75px] border border-[#e8ece7] rounded-xl p-2.5 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">Slug</label>
                  <input
                    dir="ltr"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugManual(true);
                      setForm({ ...form, slug: e.target.value });
                    }}
                    className="w-full border border-[#e8ece7] rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full h-11 rounded-xl bg-[#304b3d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'در حال ذخیره...' : editingId ? 'ذخیره ویرایش' : 'ثبت محصول در دیتابیس'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {page === 'orders' && (
          <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
            <h2 className="text-sm font-bold mb-4">سفارش‌های فروشگاه</h2>
            {orders.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#929991]">هنوز سفارشی ثبت نشده است.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[600px] text-right">
                  <thead>
                    <tr className="border-b border-[#e8ece7] bg-[#fafbf9] text-[11px] text-[#929991]">
                      <th className="py-3 px-2.5 font-medium">کد سفارش</th>
                      <th className="py-3 px-2.5 font-medium">مشتری</th>
                      <th className="py-3 px-2.5 font-medium">مبلغ</th>
                      <th className="py-3 px-2.5 font-medium">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o: any, i: number) => (
                      <tr key={o.id || i} className="border-b border-[#e8ece7] text-xs">
                        <td className="py-3 px-2.5 font-bold">{o.order_code || `#${o.id}`}</td>
                        <td className="py-3 px-2.5">
                          {o.customer_name || 'مشتری'} ({o.customer_phone || ''})
                        </td>
                        <td className="py-3 px-2.5 font-bold">{faNum(o.total_amount || 0)} تومان</td>
                        <td className="py-3 px-2.5">{o.status || 'ثبت شده'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {page === 'users' && isOwnerUser && (
          <div className="space-y-4">
            <form onSubmit={handleCreateTeamUser} className="bg-white border border-[#e8ece7] rounded-2xl p-5">
              <h2 className="text-sm font-bold mb-4">ایجاد حساب فروشنده یا اپراتور جدید</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  required
                  placeholder="نام کاربری"
                  value={newUserForm.username}
                  onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                  className="h-11 border border-[#e8ece7] rounded-xl px-3 text-xs outline-none"
                />
                <input
                  placeholder="نام نمایشی"
                  value={newUserForm.display_name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, display_name: e.target.value })}
                  className="h-11 border border-[#e8ece7] rounded-xl px-3 text-xs outline-none"
                />
                <input
                  dir="ltr"
                  placeholder="شماره موبایل (09...)"
                  value={newUserForm.phone}
                  onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                  className="h-11 border border-[#e8ece7] rounded-xl px-3 text-xs outline-none"
                />
                <input
                  type="password"
                  required
                  placeholder="رمز عبور (حداقل ۶ کاراکتر)"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="h-11 border border-[#e8ece7] rounded-xl px-3 text-xs outline-none"
                />
                <select
                  value={newUserForm.role}
                  onChange={(e) =>
                    setNewUserForm({ ...newUserForm, role: e.target.value as 'seller' | 'operator' })
                  }
                  className="h-11 border border-[#e8ece7] rounded-xl px-3 text-xs bg-white outline-none"
                >
                  <option value="seller">فروشنده (محصولات)</option>
                  <option value="operator">اپراتور (سفارش‌ها)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="mt-3.5 h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'در حال ثبت...' : 'ایجاد حساب کاربری'}</span>
              </button>
            </form>

            <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
              <h2 className="text-sm font-bold mb-4">لیست کاربران پنل</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[600px] text-right">
                  <thead>
                    <tr className="border-b border-[#e8ece7] bg-[#fafbf9] text-[11px] text-[#929991]">
                      <th className="py-3 px-2.5 font-medium">نام کاربری</th>
                      <th className="py-3 px-2.5 font-medium">نام</th>
                      <th className="py-3 px-2.5 font-medium">موبایل</th>
                      <th className="py-3 px-2.5 font-medium">نقش</th>
                      <th className="py-3 px-2.5 font-medium">وضعیت</th>
                      <th className="py-3 px-2.5 font-medium">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamUsers.map((u: any) => (
                      <tr key={u.id} className="border-b border-[#e8ece7] text-xs">
                        <td className="py-3 px-2.5 font-bold">{u.username}</td>
                        <td className="py-3 px-2.5">{u.display_name || '-'}</td>
                        <td className="py-3 px-2.5" dir="ltr">
                          {u.phone || '-'}
                        </td>
                        <td className="py-3 px-2.5">{roleLabel(u.role)}</td>
                        <td className="py-3 px-2.5">{u.is_active ? 'فعال' : 'غیرفعال'}</td>
                        <td className="py-3 px-2.5">
                          {u.role !== 'owner' ? (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => toggleUserActive(u)}
                                className="px-2.5 py-1 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-[11px] font-bold"
                              >
                                {u.is_active ? 'غیرفعال' : 'فعال'}
                              </button>
                              <button
                                onClick={() => deleteTeamUser(u.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#fff0ee] text-[#b85f54] text-[11px] font-bold"
                              >
                                حذف
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#929991]">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#304b3d]" />
                              <span>حساب اصلی</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
              <h2 className="text-sm font-bold mb-3">آخرین گزارش‌های امنیتی (Audit Logs)</h2>
              <div className="space-y-1.5 text-xs">
                {auditLogs.slice(0, 12).map((l: any) => (
                  <div
                    key={l.id}
                    className="flex justify-between items-center border-b border-[#e8ece7] pb-2 text-[11px]"
                  >
                    <span>
                      <strong>{l.username}</strong> — {l.action}{' '}
                      {l.details ? <span className="text-[#929991]">({l.details})</span> : null}
                    </span>
                    <span className="text-[#929991]">
                      {l.created_at ? new Date(l.created_at).toLocaleString('fa-IR') : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {page === 'magazine' && isOwnerUser && <AdminMagazineModule onNotify={showToast} />}

        {page === 'account' && (
          <form onSubmit={handleSaveSelfProfile} className="bg-white border border-[#e8ece7] rounded-2xl p-5 max-w-2xl">
            <h2 className="text-sm font-bold mb-4">تغییر نام کاربری، مشخصات و رمز عبور</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold mb-1.5">نام کاربری</label>
                <input
                  required
                  value={selfForm.username}
                  onChange={(e) => setSelfForm({ ...selfForm, username: e.target.value })}
                  className="w-full h-11 border border-[#e8ece7] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1.5">نام نمایشی</label>
                <input
                  value={selfForm.display_name}
                  onChange={(e) => setSelfForm({ ...selfForm, display_name: e.target.value })}
                  className="w-full h-11 border border-[#e8ece7] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold mb-1.5">شماره موبایل (برای ورود پیامکی)</label>
                <input
                  dir="ltr"
                  value={selfForm.phone}
                  onChange={(e) => setSelfForm({ ...selfForm, phone: e.target.value })}
                  placeholder="09123456789"
                  className="w-full h-11 border border-[#e8ece7] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1.5">رمز عبور فعلی (در صورت تغییر رمز)</label>
                <input
                  type="password"
                  value={selfForm.currentPassword}
                  onChange={(e) => setSelfForm({ ...selfForm, currentPassword: e.target.value })}
                  className="w-full h-11 border border-[#e8ece7] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1.5">رمز عبور جدید (اختیاری)</label>
                <input
                  type="password"
                  value={selfForm.newPassword}
                  onChange={(e) => setSelfForm({ ...selfForm, newPassword: e.target.value })}
                  className="w-full h-11 border border-[#e8ece7] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-4 h-11 px-6 rounded-xl bg-[#304b3d] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره تغییرات حساب'}</span>
            </button>
          </form>
        )}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#e8ece7] flex justify-around py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] z-20">
        <button
          onClick={() => setPage('dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] ${
            page === 'dashboard' ? 'text-[#304b3d] font-extrabold' : 'text-[#8b928a]'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>داشبورد</span>
        </button>
        <button
          onClick={() => setPage('products')}
          className={`flex flex-col items-center gap-1 text-[10px] ${
            page === 'products' ? 'text-[#304b3d] font-extrabold' : 'text-[#8b928a]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>محصولات</span>
        </button>
        {canEditProducts && (
          <button
            onClick={openNewProduct}
            className={`flex flex-col items-center gap-1 text-[10px] ${
              page === 'add' ? 'text-[#304b3d] font-extrabold' : 'text-[#8b928a]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>افزودن</span>
          </button>
        )}
        <button
          onClick={() => setPage('account')}
          className={`flex flex-col items-center gap-1 text-[10px] ${
            page === 'account' ? 'text-[#304b3d] font-extrabold' : 'text-[#8b928a]'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>حساب من</span>
        </button>
      </nav>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-6 bg-[#263e32] text-white px-4 py-3 rounded-xl text-xs z-40 shadow-lg inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-[#b8d4c2]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}