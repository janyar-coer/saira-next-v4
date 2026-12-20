'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  BookOpen,
  Check,
  ChevronLeft,
  CreditCard,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  Truck,
  User,
  X,
  Zap,
} from 'lucide-react';
import SizeGuideModal, { type GuideTab } from '@/components/SizeGuideModal';
interface ProductColor {
  name: string;
  hex: string;
}

interface ProductItem {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice: number;
  image: string;
  colors: ProductColor[];
  sizes: string[];
  popular: number;
  newest: number;
  rating: string;
  desc: string;
}

interface CategoryItem {
  slug: string;
  title: string;
  image: string;
}

interface CartItem {
  productId: number;
  size: string;
  color: string;
  qty: number;
}

interface AddressItem {
  id: number;
  title: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postal: string;
  isDefault: boolean;
}

interface OrderItem {
  code: string;
  date: string;
  status: string;
  stage: number;
  shippingName: string;
  paymentName: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  addressText: string;
  items: Array<{
    productId?: number;
    name: string;
    size?: string;
    color?: string;
    qty: number;
    price: number;
  }>;
}

interface UserProfile {
  name: string;
  phone: string;
  email: string;
  token?: string;
}

const FREE_SHIPPING_THRESHOLD = 2000000;

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { slug: 'all', title: 'همه محصولات', image: '/uploads/pic/logo.webp' },
  { slug: 'off', title: 'حراج و تخفیف', image: '/uploads/pic/cat-off.webp' },
  { slug: 'women', title: 'زنانه', image: '/uploads/pic/cat-women.webp' },
  { slug: 'men', title: 'مردانه', image: '/uploads/pic/cat-men.webp' },
  { slug: 'kids', title: 'بچه‌گانه', image: '/uploads/pic/cat-kids.webp' },
  { slug: 'shoes', title: 'کیف و کفش', image: '/uploads/pic/cat-shoes.webp' },
  { slug: 'sport', title: 'ورزشی', image: '/uploads/pic/cat-sport.webp' },
];

const FALLBACK_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    name: 'کاپشن زمستانی مدل Alpine',
    category: 'مردانه',
    price: 3250000,
    oldPrice: 3600000,
    image: '/uploads/pic/hero.webp',
    colors: [
      { name: 'سبز', hex: '#304b3d' },
      { name: 'مشکی', hex: '#242524' },
      { name: 'کرم', hex: '#d7c6ad' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    popular: 99,
    newest: 8,
    rating: '۴.۹',
    desc: 'کاپشن گرم و سبک با طراحی مدرن و عایق حرارتی مناسب روزهای سرد و استایل شهری.',
  },
];

const faNum = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('fa-IR');
const toman = (n: number) => `${faNum(n)} تومان`;

function handleImgFallback(
  e: React.SyntheticEvent<HTMLImageElement>,
  fallback = '/uploads/pic/logo.webp'
) {
  const img = e.currentTarget;
  if (img.dataset.fb === '1') return;
  img.dataset.fb = '1';
  img.src = fallback;
}

export default function SairaStorefront({
  initialConfig,
  initialProducts,
}: {
  initialConfig?: any;
  initialProducts?: any[];
}) {
  const [products, setProducts] = useState<ProductItem[]>(() =>
    normalizeProducts(initialProducts)
  );
  const [categories, setCategories] = useState<CategoryItem[]>(() =>
    normalizeCategories(initialConfig?.categories)
  );
  const [topbarText, setTopbarText] = useState<string>(
    initialConfig?.topbar_text ||
      'ارسال رایگان برای سفارش‌های بالای ۲,۰۰۰,۰۰۰ تومان — کد تخفیف ویژه: SAIRA10'
  );
  const [heroSlide, setHeroSlide] = useState<{
    title: string;
    subtitle: string;
    image: string;
    ctaText: string;
  }>(() => {
    const slides = Array.isArray(initialConfig?.hero_slides)
      ? initialConfig.hero_slides
      : [];
    return (
      slides[0] || {
        title: 'کالکشن جدید پوشاک سایرا شاپ',
        subtitle:
          'انتخابی شیک برای استایل روزمره و رسمی با ضمانت اصالت و کیفیت ماندگار.',
        image: '/uploads/pic/hero.webp',
        ctaText: 'مشاهده محصولات',
      }
    );
  });

  const [view, setView] = useState<'home' | 'shop' | 'cart' | 'checkout' | 'account'>('home');
  const [accountTab, setAccountTab] = useState<
    'orders' | 'addresses' | 'favorites' | 'profile' | 'support'
  >('orders');
  const [searchOpen, setSearchOpen] = useState(false);
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<any>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [coupon, setCoupon] = useState<{ code: string; rate: number } | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [filterSearch, setFilterSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('همه محصولات');
  const [filterSize, setFilterSize] = useState('');
  const [filterColor, setFilterColor] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterSort, setFilterSort] = useState<'newest' | 'popular' | 'cheap' | 'expensive'>(
    'newest'
  );

  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [detailImg, setDetailImg] = useState('');
  const [detailSize, setDetailSize] = useState('');
  const [detailColor, setDetailColor] = useState('');
  const [detailQty, setDetailQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeGuideTab, setSizeGuideTab] = useState<GuideTab>('tshirt');
  const [authOpen, setAuthOpen] = useState(false);
  const [authStep, setAuthStep] = useState<1 | 2>(1);
  const [authPhone, setAuthPhone] = useState('');
  const [authChallenge, setAuthChallenge] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '']);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [otpSeconds, setOtpSeconds] = useState(120);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [chkStep, setChkStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedAddrId, setSelectedAddrId] = useState<number | null>(null);
  const [newAddrMode, setNewAddrMode] = useState(true);
  const [chkAddr, setChkAddr] = useState({
    name: '',
    phone: '',
    province: '',
    city: '',
    address: '',
    postal: '',
  });
  const [shipMethod, setShipMethod] = useState<'pishtaz' | 'express' | 'pickup'>('pishtaz');
  const [payMethod, setPayMethod] = useState<'online' | 'cod'>('online');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderItem | null>(null);

  const [trackingOrder, setTrackingOrder] = useState<OrderItem | null>(null);

  const [newAccAddr, setNewAccAddr] = useState({
    title: '',
    name: '',
    phone: '',
    province: '',
    city: '',
    postal: '',
    address: '',
  });
  const [profForm, setProfForm] = useState({ name: '', phone: '', email: '' });
  const [supportForm, setSupportForm] = useState({ subject: '', message: '' });

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3400);
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem('sairashop_v3_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.user) {
          setUser(parsed.user);
          setProfForm({
            name: parsed.user.name || '',
            phone: parsed.user.phone || '',
            email: parsed.user.email || '',
          });
        }
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (parsed.coupon) setCoupon(parsed.coupon);
        if (Array.isArray(parsed.addresses)) setAddresses(parsed.addresses);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
      }
    } catch {}

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category');
      if (catParam) {
        setFilterCategory(catParam);
        setView('shop');
      }
      const payStatus = params.get('payment');
      const ordCode = params.get('orderCode');
      if (payStatus === 'success') {
        showToast(`پرداخت سفارش ${ordCode || ''} با موفقیت تایید شد`);
      } else if (payStatus === 'failed') {
        showToast(`پرداخت سفارش ${ordCode || ''} ناموفق یا لغو شد`);
      }
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        'sairashop_v3_state',
        JSON.stringify({ user, cart, favorites, coupon, addresses, orders })
      );
    } catch {}
  }, [hydrated, user, cart, favorites, coupon, addresses, orders]);

  useEffect(() => {
    if (!user?.phone) return;
    fetch(`/api/customer/orders?phone=${encodeURIComponent(user.phone)}`, {
      headers: user.token ? { Authorization: `Bearer ${user.token}` } : {},
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.ok && Array.isArray(res.orders) && res.orders.length > 0) {
          setOrders(res.orders);
        }
      })
      .catch(() => {});
  }, [user?.phone, user?.token]);

useEffect(() => {
  if (!user?.phone) return;

  fetch('/api/orders?limit=50', { credentials: 'include', cache: 'no-store' })
    .then((r) => r.json())
    .then((res) => {
      const items = res?.items || res?.data?.items;
      if (!Array.isArray(items) || items.length === 0) return;

      const mapped: OrderItem[] = items.map((o: any) => {
        const stMap: Record<string, { label: string; stage: number }> = {
          pending: { label: 'در انتظار پرداخت', stage: 1 },
          paid: { label: 'پرداخت شده — در حال آماده‌سازی', stage: 2 },
          processing: { label: 'در حال پردازش', stage: 2 },
          shipped: { label: 'ارسال شده', stage: 3 },
          delivered: { label: 'تحویل شده', stage: 4 },
          failed: { label: 'ناموفق', stage: 1 },
          cancelled: { label: 'لغو شده', stage: 1 },
        };
        const st = stMap[o.status] || { label: o.status || 'ثبت شده', stage: 1 };

        const shipNames: Record<string, string> = {
          post: 'پست پیشتاز',
          courier: 'ارسال سریع',
          pickup: 'دریافت حضوری',
        };
        const payNames: Record<string, string> = {
          zibal: 'پرداخت آنلاین زیبال',
          cod: 'پرداخت هنگام تحویل',
        };

        return {
          code: o.orderCode,
          date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('fa-IR') : '',
          status: st.label,
          stage: st.stage,
          shippingName: shipNames[o.shippingMethod] || o.shippingMethod,
          paymentName: payNames[o.paymentMethod] || o.paymentMethod,
          subtotal: Number(o.subtotal),
          discount: Number(o.discountAmount),
          shipping: Number(o.shippingCost),
          total: Number(o.totalAmount),
          addressText: '',
          items: Array.isArray(o.items)
            ? o.items.map((it: any) => {
                const prod = products.find((p) => p.id === Number(it.productId));
                return {
                  productId: Number(it.productId),
                  name: prod?.name || `محصول #${it.productId}`,
                  qty: Number(it.quantity),
                  price: Number(it.unitPrice),
                };
              })
            : [],
        };
      });

      setOrders(mapped);
    })
    .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [user?.phone]);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((s, item) => {
        const p = products.find((x) => x.id === item.productId);
        return s + (p ? p.price * item.qty : 0);
      }, 0),
    [cart, products]
  );
  const cartDiscount = useMemo(
    () => (coupon ? Math.round(cartSubtotal * coupon.rate) : 0),
    [cartSubtotal, coupon]
  );

  const popularProducts = useMemo(
    () => [...products].sort((a, b) => b.popular - a.popular).slice(0, 4),
    [products]
  );
  const newestProducts = useMemo(
    () => [...products].sort((a, b) => b.newest - a.newest).slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = filterSearch.trim();
    const minP = Number(filterMinPrice) || 0;
    const maxP = Number(filterMaxPrice) || Infinity;

    const list = products.filter((p) => {
      const catMatch =
        filterCategory === 'همه محصولات' ||
        filterCategory === 'همه' ||
        (filterCategory === 'حراج و تخفیف' ? p.oldPrice > p.price : p.category === filterCategory);
      const qMatch = !q || p.name.includes(q) || p.category.includes(q) || p.desc.includes(q);
      const sMatch = !filterSize || p.sizes.includes(filterSize);
      const cMatch = !filterColor || p.colors.some((c) => c.name === filterColor);
      const pMatch = p.price >= minP && p.price <= maxP;
      return catMatch && qMatch && sMatch && cMatch && pMatch;
    });

    if (filterSort === 'cheap') list.sort((a, b) => a.price - b.price);
    if (filterSort === 'expensive') list.sort((a, b) => b.price - a.price);
    if (filterSort === 'popular') list.sort((a, b) => b.popular - a.popular);
    if (filterSort === 'newest') list.sort((a, b) => b.newest - a.newest);
    return list;
  }, [
    products,
    filterSearch,
    filterCategory,
    filterSize,
    filterColor,
    filterMinPrice,
    filterMaxPrice,
    filterSort,
  ]);

  function navigateTo(nextView: typeof view) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openCategoryShop(catTitle: string) {
    setFilterCategory(catTitle);
    navigateTo('shop');
  }

  function toggleFav(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    setFavorites((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showToast('از لیست علاقه‌مندی‌ها حذف شد');
        return prev.filter((x) => x !== id);
      } else {
        showToast('به لیست علاقه‌مندی‌ها اضافه شد');
        return [...prev, id];
      }
    });
  }

  function openDetail(p: ProductItem) {
    setDetailProduct(p);
    setDetailImg(p.image);
    setDetailSize(p.sizes.length === 1 ? p.sizes[0] : '');
    setDetailColor(p.colors.length === 1 ? p.colors[0].name : '');
    setDetailQty(1);
  }
  function detectSizeGuideTab(product: ProductItem | null): GuideTab {
  if (!product) return 'tshirt';
  const text = `${product.name} ${product.category}`;
  if (text.includes('کفش') || text.includes('کتانی') || text.includes('بوت') || text.includes('صندل')) return 'shoes';
  if (text.includes('کاپشن') || text.includes('پالتو')) return 'jacket';
  if (text.includes('پیراهن')) return 'shirt';
  if (text.includes('هودی') || text.includes('دورس') || text.includes('سویشرت')) return 'hoodie';
  if (text.includes('تیشرت') || text.includes('تی شرت') || text.includes('پولو')) return 'tshirt';
  if (text.includes('شلوار') || text.includes('پانتالون')) return 'pants';
  if (text.includes('کت') && !text.includes('کتانی')) return 'jacket';
  if (product.category === 'کیف و کفش') return 'shoes';
  return 'tshirt';
}
  function addDetailToCart() {
    if (!detailProduct || !detailSize || !detailColor) return;
    setCart((prev) => {
      const idx = prev.findIndex(
        (x) =>
          x.productId === detailProduct.id &&
          x.size === detailSize &&
          x.color === detailColor
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: Math.min(10, copy[idx].qty + detailQty) };
        return copy;
      }
      return [
        ...prev,
        { productId: detailProduct.id, size: detailSize, color: detailColor, qty: detailQty },
      ];
    });
    setDetailProduct(null);
    showToast('محصول با موفقیت به سبد خرید اضافه شد');
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setMiniCartOpen(true);
    }
  }

  function updateQty(idx: number, delta: number) {
    setCart((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], qty: Math.max(1, Math.min(10, copy[idx].qty + delta)) };
      return copy;
    });
  }

  function removeCartItem(idx: number) {
    setCart((prev) => prev.filter((_, i) => i !== idx));
    showToast('محصول از سبد خرید حذف شد');
  }

  function applyCouponCode() {
    const code = couponInput.trim().toUpperCase();
    if (code === 'SAIRA10' || code === 'OFF10') {
      setCoupon({ code, rate: 0.1 });
      setCouponInput('');
      showToast('کد تخفیف ۱۰ درصدی اعمال شد');
    } else {
      showToast('کد تخفیف معتبر نیست (از SAIRA10 استفاده کنید)');
    }
  }

  function openLoginModal() {
    setAuthStep(1);
    setAuthError('');
    setOtpDigits(['', '', '', '', '']);
    setAuthOpen(true);
  }

  async function handleSendOtp() {
    const clean = authPhone.trim();
    if (!/^09\d{9}$/.test(clean)) {
      setAuthError('لطفاً شماره موبایل معتبر ۱۱ رقمی وارد کنید (مثال: 09123456789)');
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
        setAuthError(data.error || 'خطا در ارسال پیامک تأیید');
      } else {
        setAuthChallenge(data.challenge || '');
        setAuthStep(2);
        setOtpSeconds(120);
        setOtpDigits(['', '', '', '', '']);
        showToast('کد تأیید ۵ رقمی به شماره شما پیامک شد');
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      }
    } catch {
      setAuthError('خطا در ارتباط با سرور پیامک');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyOtp() {
    const code = otpDigits.join('');
    if (code.length !== 5) {
      setAuthError('لطفاً کد ۵ رقمی پیامک‌شده را کامل وارد کنید');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/auth/verify', {
  credentials: 'include',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: authPhone.trim(),
          code,
          challenge: authChallenge,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error || 'کد تأیید اشتباه یا منقضی شده است');
      } else {
        const loggedUser: UserProfile = {
  name: data?.user?.fullName || user?.name || 'کاربر سایرا شاپ',
  phone: data?.user?.phone || authPhone.trim(),
  email: data?.user?.email || user?.email || '',
};
        setUser(loggedUser);
        setProfForm({
          name: loggedUser.name,
          phone: loggedUser.phone,
          email: loggedUser.email,
        });
        setAuthOpen(false);
        showToast('ورود با موفقیت انجام شد');
        navigateTo('account');
      }
    } catch {
      setAuthError('خطا در بررسی کد تأیید');
    } finally {
      setAuthLoading(false);
    }
  }

  function startCheckoutFlow() {
    if (!cart.length) {
      showToast('سبد خرید شما خالی است');
      return;
    }
    setChkStep(1);
    const def = addresses.find((a) => a.isDefault) || addresses[0];
    setSelectedAddrId(def ? def.id : null);
    setNewAddrMode(!def);
    setChkAddr((prev) => ({
      ...prev,
      name: prev.name || user?.name || '',
      phone: prev.phone || user?.phone || '',
    }));
    navigateTo('checkout');
  }

  function getShippingCost() {
    if (shipMethod === 'pickup') return 0;
    if (shipMethod === 'pishtaz') {
      return cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 49000;
    }
    return 85000;
  }

  function getShippingLabel() {
    if (shipMethod === 'pickup') return 'دریافت حضوری از فروشگاه';
    if (shipMethod === 'express') return 'ارسال سریع (۱ تا ۲ روز کاری)';
    return 'پست پیشتاز (۲ تا ۴ روز کاری)';
  }

  function submitStep1Address() {
    if (!newAddrMode && selectedAddrId) {
      const found = addresses.find((a) => a.id === selectedAddrId);
      if (found) {
        setChkAddr({
          name: found.name,
          phone: found.phone,
          province: found.province,
          city: found.city,
          address: found.address,
          postal: found.postal,
        });
        setChkStep(2);
        return;
      }
    }

    if (
      !chkAddr.name.trim() ||
      !chkAddr.phone.trim() ||
      !chkAddr.province.trim() ||
      !chkAddr.city.trim() ||
      !chkAddr.address.trim() ||
      !chkAddr.postal.trim()
    ) {
      showToast('لطفاً تمامی فیلدهای آدرس تحویل را تکمیل کنید');
      return;
    }
    if (!/^09\d{9}$/.test(chkAddr.phone.trim())) {
      showToast('شماره موبایل معتبر نیست (مثال: 09123456789)');
      return;
    }
    if (!/^\d{10}$/.test(chkAddr.postal.trim())) {
      showToast('کد پستی باید دقیقاً ۱۰ رقم باشد');
      return;
    }

    const created: AddressItem = {
      id: Date.now(),
      title: 'آدرس تحویل',
      name: chkAddr.name.trim(),
      phone: chkAddr.phone.trim(),
      province: chkAddr.province.trim(),
      city: chkAddr.city.trim(),
      address: chkAddr.address.trim(),
      postal: chkAddr.postal.trim(),
      isDefault: addresses.length === 0,
    };
    setAddresses((prev) => [...prev, created]);
    setSelectedAddrId(created.id);
    setChkStep(2);
  }

  async function finalizeOrder() {
  if (!cart.length) {
    showToast('سبد خرید خالی است');
    return;
  }

  const shipping = getShippingCost();
  const total = Math.max(0, cartSubtotal - cartDiscount + shipping);
  const fullAddress = `${chkAddr.province}، ${chkAddr.city}، ${chkAddr.address} (کد پستی: ${chkAddr.postal})`;

  const apiShippingMethod =
    shipMethod === 'express'
      ? 'courier'
      : shipMethod === 'pickup'
      ? 'pickup'
      : 'post';

  const apiPaymentMethod = payMethod === 'online' ? 'zibal' : 'cod';

  setSubmittingOrder(true);

  try {
    // ۱) ثبت سفارش در بک‌اند نسخه ۴
    const createRes = await fetch('/api/orders', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((c) => ({
          productId: c.productId,
          quantity: c.qty,
        })),
        shippingMethod: apiShippingMethod,
        paymentMethod: apiPaymentMethod,
        couponCode: coupon?.code || undefined,
      }),
    });

    const createData = await createRes.json();
    if (!createRes.ok || !createData?.ok) {
      showToast(createData?.error || 'خطا در ثبت سفارش');
      setSubmittingOrder(false);
      return;
    }

    const created = createData.data || createData;
    const orderId = Number(created.id);
    const orderCode = created.orderCode || '';
    const serverTotal = Number(created.totalAmount ?? total);

    // ۲) اگر پرداخت آنلاین است، از درگاه زیبال توکن بگیر و ریدایرکت کن
    if (payMethod === 'online') {
      const payRes = await fetch('/api/payment', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      const payData = await payRes.json();
      const payUrl = payData?.paymentUrl || payData?.data?.paymentUrl;

      if (payRes.ok && payData?.ok && payUrl) {
        window.location.href = payUrl;
        return;
      }

      showToast(payData?.error || 'خطا در ایجاد تراکنش پرداخت');
      setSubmittingOrder(false);
      return;
    }

    // ۳) پرداخت در محل — سفارش ثبت شده و تمام
    const orderItems = cart.map((item) => {
      const p = products.find((x) => x.id === item.productId);
      return {
        productId: item.productId,
        name: p?.name || `محصول #${item.productId}`,
        size: item.size,
        color: item.color,
        qty: item.qty,
        price: p?.price || 0,
      };
    });

    const createdOrder: OrderItem = {
      code: orderCode,
      date: new Date().toLocaleDateString('fa-IR'),
      status: 'ثبت شده (پرداخت در محل)',
      stage: 2,
      shippingName: getShippingLabel(),
      paymentName: 'پرداخت هنگام تحویل',
      subtotal: cartSubtotal,
      discount: cartDiscount,
      shipping: Math.max(0, serverTotal - (cartSubtotal - cartDiscount)),
      total: serverTotal,
      addressText: fullAddress,
      items: orderItems,
    };

    setOrders((prev) => [createdOrder, ...prev]);
    setLastOrder(createdOrder);
    setCart([]);
    setCoupon(null);
    setChkStep(4);
    showToast('سفارش شما با موفقیت ثبت شد');
  } catch {
    showToast('خطا در ارتباط با سرور هنگام ثبت سفارش');
  } finally {
    setSubmittingOrder(false);
  }
}
  return (
    <div className="pb-[calc(68px+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="hidden md:block bg-[#304b3d] text-white text-[11px] py-2 px-4 text-center">
        {topbarText}
      </div>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e9eae5]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <button
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-right group"
          >
            <img
              src="/uploads/pic/logo.webp"
              alt="سایرا شاپ"
              onError={(e) => handleImgFallback(e)}
              className="w-9 h-9 rounded-xl object-contain border border-[#e9eae5] bg-white p-0.5"
            />
            <div>
              <span className="block text-base lg:text-lg font-extrabold tracking-tight text-[#242722]">
                سایرا شاپ
              </span>
              <span className="block text-[9px] font-bold tracking-[1.6px] text-[#7d9281] uppercase">
                SAIRA SHOP
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#5b6158]">
            <button
              onClick={() => navigateTo('home')}
              className={`py-1.5 transition ${
                view === 'home' ? 'text-[#304b3d] font-bold' : 'hover:text-[#304b3d]'
              }`}
            >
              خانه
            </button>
            <button
              onClick={() => openCategoryShop('همه محصولات')}
              className={`py-1.5 transition ${
                view === 'shop' ? 'text-[#304b3d] font-bold' : 'hover:text-[#304b3d]'
              }`}
            >
              فروشگاه
            </button>
            {categories
              .filter((c) => c.slug !== 'all')
              .slice(0, 3)
              .map((c) => (
                <button
                  key={c.slug}
                  onClick={() => openCategoryShop(c.title)}
                  className="py-1.5 hover:text-[#304b3d] transition"
                >
                  {c.title}
                </button>
              ))}
            <a
              href="/magazine"
              className="py-1.5 hover:text-[#304b3d] transition inline-flex items-center gap-1"
            >
              <BookOpen className="w-4 h-4" />
              <span>مجله سایرا</span>
            </a>
          </nav>

          <div className="flex items-center gap-2 lg:gap-2.5">
            <button
              onClick={() => setSearchOpen((s) => !s)}
              aria-label="جستجو"
              className="h-10 lg:h-[42px] min-w-[40px] px-2.5 lg:px-3.5 rounded-xl border border-[#e9eae5] bg-white hover:border-[#304b3d] hover:text-[#304b3d] inline-flex items-center justify-center gap-2 text-xs font-semibold transition"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setAccountTab('favorites');
                navigateTo('account');
              }}
              aria-label="علاقه‌مندی‌ها"
              className="hidden lg:inline-flex h-[42px] px-3.5 rounded-xl border border-[#e9eae5] bg-white hover:border-[#304b3d] hover:text-[#304b3d] items-center justify-center gap-2 text-xs font-semibold transition"
            >
              <Heart className="w-4 h-4" />
              <span className="min-w-[19px] h-[19px] px-1.5 rounded-full bg-[#304b3d] text-white text-[10px] font-bold inline-flex items-center justify-center">
                {faNum(favorites.length)}
              </span>
            </button>

            <button
              onClick={() => (user ? navigateTo('account') : openLoginModal())}
              className="hidden lg:inline-flex h-[42px] px-3.5 rounded-xl border border-[#e9eae5] bg-white hover:border-[#304b3d] hover:text-[#304b3d] items-center justify-center gap-2 text-xs font-semibold transition"
            >
              <User className="w-4 h-4" />
              <span>{user ? user.name : 'ورود / ثبت‌نام'}</span>
            </button>

            <button
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setMiniCartOpen(true);
                } else {
                  navigateTo('cart');
                }
              }}
              aria-label="سبد خرید"
              className="relative h-10 lg:h-[42px] min-w-[40px] px-2.5 lg:px-3.5 rounded-xl border border-[#e9eae5] bg-white hover:border-[#304b3d] hover:text-[#304b3d] inline-flex items-center justify-center gap-2 text-xs font-semibold transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden lg:inline">سبد خرید</span>
              <span className="absolute -top-1.5 -left-1.5 lg:static min-w-[19px] h-[19px] px-1.5 rounded-full bg-[#304b3d] text-white text-[10px] font-bold inline-flex items-center justify-center">
                {faNum(cartCount)}
              </span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-[#e9eae5] bg-white py-3">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div className="flex items-center gap-2.5 bg-[#f7f8f5] border border-[#e9eae5] rounded-xl px-3.5 h-11">
                <Search className="w-4 h-4 text-[#898d85]" />
                <input
                  type="text"
                  autoFocus
                  value={filterSearch}
                  onChange={(e) => {
                    setFilterSearch(e.target.value);
                    if (view !== 'shop') navigateTo('shop');
                  }}
                  placeholder="جستجوی نام محصول یا دسته‌بندی..."
                  className="flex-1 bg-transparent outline-none text-[13px]"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="h-8 px-3 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-xs font-semibold"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {view === 'home' && (
          <section className="py-5 lg:py-8">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div
                className="rounded-[20px] overflow-hidden min-h-[220px] md:min-h-[300px] lg:min-h-[350px] p-6 md:px-12 lg:px-16 text-white flex flex-col justify-center relative bg-cover bg-center"
                style={{
                  backgroundImage: `linear-gradient(270deg, rgba(22, 39, 30, 0.90) 0%, rgba(22, 39, 30, 0.50) 60%, rgba(22, 39, 30, 0.18) 100%), url('${heroSlide.image}')`,
                }}
              >
                <div className="text-[10px] font-bold tracking-[1.6px] text-[#d1dfd3] uppercase mb-1.5">
                  SAIRA SHOP COLLECTION / 2026
                </div>
                <h1 className="text-2xl md:text-4xl font-extrabold leading-snug my-1.5 max-w-xl">
                  {heroSlide.title}
                </h1>
                <p className="text-xs md:text-sm text-[#e4ebe5] max-w-md mb-5 leading-relaxed">
                  {heroSlide.subtitle}
                </p>
                <button
                  onClick={() => openCategoryShop('همه محصولات')}
                  className="w-max bg-white text-[#304b3d] hover:bg-[#eaf0eb] px-5 py-3 rounded-xl text-[13px] font-bold inline-flex items-center gap-2 transition"
                >
                  <span>{heroSlide.ctaText || 'مشاهده محصولات'}</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-end justify-between gap-3 mt-8 lg:mt-11 mb-4 lg:mb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    EXPLORE
                  </div>
                  <h2 className="text-lg lg:text-[22px] font-extrabold">دسته‌بندی محصولات</h2>
                </div>
                <button
                  onClick={() => openCategoryShop('همه محصولات')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#304b3d] hover:underline"
                >
                  <span>مشاهده همه</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-4 lg:gap-7 overflow-x-auto pb-2 no-scrollbar">
                {categories.map((cat, idx) => (
                  <button
                    key={cat.slug}
                    onClick={() => openCategoryShop(cat.title)}
                    className={`flex flex-col items-center gap-2 min-w-[76px] text-xs transition group ${
                      idx === 0 ? 'text-[#304b3d] font-bold' : 'text-[#666c63] font-medium'
                    }`}
                  >
                    <span
                      className={`w-[70px] h-[70px] lg:w-[86px] lg:h-[86px] rounded-full p-[3px] border-2 bg-white shadow-sm overflow-hidden transition group-hover:border-[#304b3d] group-hover:-translate-y-0.5 ${
                        idx === 0 ? 'border-[#304b3d]' : 'border-transparent'
                      }`}
                    >
                      <img
                        src={cat.image}
                        alt={cat.title}
                        onError={(e) => handleImgFallback(e)}
                        className="w-full h-full object-cover rounded-full"
                      />
                    </span>
                    <span className="whitespace-nowrap">{cat.title}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-end justify-between gap-3 mt-8 lg:mt-11 mb-4 lg:mb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    MOST POPULAR
                  </div>
                  <h2 className="text-lg lg:text-[22px] font-extrabold">محبوب‌ترین محصولات</h2>
                </div>
                <button
                  onClick={() => openCategoryShop('همه محصولات')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#304b3d] hover:underline"
                >
                  <span>همه محصولات</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                {popularProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isFav={favorites.includes(p.id)}
                    onToggleFav={toggleFav}
                    onOpenDetail={openDetail}
                  />
                ))}
              </div>

              <div className="flex items-end justify-between gap-3 mt-8 lg:mt-11 mb-4 lg:mb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    NEW ARRIVALS
                  </div>
                  <h2 className="text-lg lg:text-[22px] font-extrabold">تازه‌های سایرا شاپ</h2>
                </div>
                <button
                  onClick={() => openCategoryShop('همه محصولات')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#304b3d] hover:underline"
                >
                  <span>مشاهده همه</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                {newestProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isFav={favorites.includes(p.id)}
                    onToggleFav={toggleFav}
                    onOpenDetail={openDetail}
                  />
                ))}
              </div>

              <div className="mt-10 bg-white border border-[#e9eae5] rounded-[20px] p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center shrink-0">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <strong className="text-sm sm:text-base font-extrabold block">
                      مجله سایرا؛ راهنمای خرید، ست کردن و ترندهای مد
                    </strong>
                    <span className="text-xs text-[#898d85]">
                      مقالات تخصصی انتخاب سایز، ترکیب رنگ و پیشنهاد محصولات مرتبط در حین مطالعه
                    </span>
                  </div>
                </div>
                <a
                  href="/magazine"
                  className="h-11 px-5 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>ورود به مجله سایرا</span>
                  <ChevronLeft className="w-4 h-4" />
                </a>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-6">
                <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-xs mb-0.5">ارسال سریع و رایگان</strong>
                    <span className="text-[11px] text-[#898d85]">خرید بالای ۲ میلیون تومان</span>
                  </div>
                </div>

                <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-xs mb-0.5">ضمانت اصالت کالا</strong>
                    <span className="text-[11px] text-[#898d85]">تضمین کیفیت و دوخت</span>
                  </div>
                </div>

                <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center shrink-0">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-xs mb-0.5">۷ روز بازگشت کالا</strong>
                    <span className="text-[11px] text-[#898d85]">تعویض سایز بدون دغدغه</span>
                  </div>
                </div>

                <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <strong className="block text-xs mb-0.5">پشتیبانی پاسخگو</strong>
                    <span className="text-[11px] text-[#898d85]">شنبه تا پنجشنبه، ۹ تا ۱۸</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {view === 'shop' && (
          <section className="py-5 lg:py-8">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    SAIRA COLLECTION
                  </div>
                  <h1 className="text-2xl lg:text-[28px] font-extrabold">فروشگاه محصولات</h1>
                </div>
                <span className="text-xs text-[#898d85]">
                  {faNum(filteredProducts.length)} محصول یافت شد
                </span>
              </div>

              <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 mb-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <input
                    type="text"
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    placeholder="جستجوی نام محصول..."
                    className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-[13px] outline-none focus:border-[#304b3d]"
                  />

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] bg-white outline-none focus:border-[#304b3d]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterSize}
                    onChange={(e) => setFilterSize(e.target.value)}
                    className="h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] bg-white outline-none focus:border-[#304b3d]"
                  >
                    <option value="">همه سایزها</option>
                    {['S', 'M', 'L', 'XL', '38', '39', '40', '41', '42', 'استاندارد'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterColor}
                    onChange={(e) => setFilterColor(e.target.value)}
                    className="h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] bg-white outline-none focus:border-[#304b3d]"
                  >
                    <option value="">همه رنگ‌ها</option>
                    {['مشکی', 'سفید', 'کرم', 'سبز', 'قهوه‌ای', 'قرمز'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      value={filterMinPrice}
                      onChange={(e) => setFilterMinPrice(e.target.value)}
                      placeholder="حداقل قیمت"
                      className="min-w-0 flex-1 h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] outline-none focus:border-[#304b3d]"
                    />
                    <input
                      type="number"
                      value={filterMaxPrice}
                      onChange={(e) => setFilterMaxPrice(e.target.value)}
                      placeholder="حداکثر قیمت"
                      className="min-w-0 flex-1 h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] outline-none focus:border-[#304b3d]"
                    />
                  </div>

                  <select
                    value={filterSort}
                    onChange={(e) => setFilterSort(e.target.value as any)}
                    className="h-11 border border-[#e9eae5] rounded-xl px-3 text-[13px] bg-white outline-none focus:border-[#304b3d]"
                  >
                    <option value="newest">جدیدترین</option>
                    <option value="popular">پرفروش‌ترین</option>
                    <option value="cheap">ارزان‌ترین</option>
                    <option value="expensive">گران‌ترین</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-[#e9eae5] rounded-2xl py-12 px-5 text-center">
                  <h3 className="font-bold text-base mb-1">محصولی با این مشخصات پیدا نشد</h3>
                  <p className="text-xs text-[#898d85] mb-4">فیلترها را تغییر دهید یا پاک کنید.</p>
                  <button
                    onClick={() => {
                      setFilterSearch('');
                      setFilterCategory('همه محصولات');
                      setFilterSize('');
                      setFilterColor('');
                      setFilterMinPrice('');
                      setFilterMaxPrice('');
                    }}
                    className="h-10 px-5 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                  >
                    پاک کردن فیلترها
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                  {filteredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      isFav={favorites.includes(p.id)}
                      onToggleFav={toggleFav}
                      onOpenDetail={openDetail}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {view === 'cart' && (
          <section className="py-5 lg:py-8">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    YOUR SHOPPING BAG
                  </div>
                  <h1 className="text-2xl lg:text-[28px] font-extrabold">سبد خرید</h1>
                </div>
                <span className="text-xs text-[#898d85]">{faNum(cartCount)} کالا</span>
              </div>

              {cart.length === 0 ? (
                <div className="bg-white border border-[#e9eae5] rounded-2xl py-12 px-5 text-center">
                  <h3 className="font-bold text-base mb-1">سبد خرید شما خالی است</h3>
                  <p className="text-xs text-[#898d85] mb-5">هنوز محصولی به سبد خرید اضافه نکرده‌اید.</p>
                  <button
                    onClick={() => navigateTo('shop')}
                    className="h-11 px-6 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                  >
                    رفتن به فروشگاه
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start">
                  <div>
                    <div className="bg-[#eaf0eb] rounded-2xl p-4 mb-4 text-[#22382d] text-xs">
                      {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                        <span>
                          <strong>تبریک!</strong> سفارش شما شامل ارسال رایگان است.
                        </span>
                      ) : (
                        <span>
                          تنها <strong>{toman(FREE_SHIPPING_THRESHOLD - cartSubtotal)}</strong> دیگر تا ارسال رایگان فاصله دارید.
                        </span>
                      )}
                      <div className="h-1.5 bg-[#304b3d]/15 rounded-full overflow-hidden mt-2.5">
                        <div
                          className="h-full bg-[#304b3d] rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 sm:p-5 divide-y divide-[#e9eae5]">
                      {cart.map((item, idx) => {
                        const p = products.find((x) => x.id === item.productId) || FALLBACK_PRODUCTS[0];
                        return (
                          <div
                            key={`${item.productId}-${item.size}-${item.color}`}
                            className="flex gap-3.5 py-4 first:pt-0 last:pb-0"
                          >
                            <img
                              src={p.image}
                              alt={p.name}
                              onError={(e) => handleImgFallback(e)}
                              className="w-20 h-24 sm:w-24 sm:h-28 object-cover rounded-xl shrink-0"
                            />
                            <div className="flex-1 min-w-0 flex flex-col">
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <div className="font-bold text-sm mb-1">{p.name}</div>
                                  <div className="text-[11px] text-[#898d85]">
                                    {p.category} · سایز: {item.size} · رنگ: {item.color}
                                  </div>
                                </div>
                                <button
                                  onClick={() => removeCartItem(idx)}
                                  className="text-[11px] text-[#c65e53] font-semibold inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>

                              <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                                <div className="inline-flex items-center border border-[#e9eae5] rounded-xl h-9 bg-white">
                                  <button
                                    onClick={() => updateQty(idx, 1)}
                                    className="w-8 h-8 grid place-items-center text-base"
                                  >
                                    +
                                  </button>
                                  <span className="min-w-[26px] text-center font-bold text-xs">
                                    {faNum(item.qty)}
                                  </span>
                                  <button
                                    onClick={() => updateQty(idx, -1)}
                                    className="w-8 h-8 grid place-items-center text-base"
                                  >
                                    −
                                  </button>
                                </div>
                                <strong className="text-sm font-extrabold">
                                  {toman(p.price * item.qty)}
                                </strong>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <aside className="bg-white border border-[#e9eae5] rounded-2xl p-5 sticky top-24">
                    <h3 className="text-base font-bold mb-3.5">خلاصه سفارش</h3>

                    {coupon ? (
                      <div className="flex items-center justify-between bg-[#eaf0eb] text-[#304b3d] px-3 py-2.5 rounded-xl text-xs font-semibold mb-3">
                        <span>کد تخفیف {coupon.code} (۱۰٪) اعمال شد</span>
                        <button onClick={() => setCoupon(null)} className="text-[#c65e53] text-[11px]">
                          حذف
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2 mb-3.5">
                        <input
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="کد تخفیف (SAIRA10)"
                          className="flex-1 h-11 border border-[#e9eae5] rounded-xl px-3 text-xs outline-none focus:border-[#304b3d]"
                        />
                        <button
                          onClick={applyCouponCode}
                          className="h-11 px-4 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                        >
                          اعمال
                        </button>
                      </div>
                    )}

                    <div className="flex justify-between text-xs text-[#676c64] my-3">
                      <span>جمع محصولات</span>
                      <strong className="text-[#242722]">{toman(cartSubtotal)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-[#676c64] my-3">
                      <span>تخفیف</span>
                      <strong className="text-[#304b3d]">{toman(cartDiscount)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-[#676c64] my-3">
                      <span>هزینه ارسال</span>
                      <strong className="text-[#242722]">
                        {cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 'رایگان' : 'محاسبه در مرحله بعد'}
                      </strong>
                    </div>

                    <div className="border-t border-[#e9eae5] mt-4 pt-4 flex justify-between items-center font-extrabold">
                      <span className="text-sm">مبلغ قابل پرداخت</span>
                      <span className="text-lg text-[#304b3d]">
                        {toman(Math.max(0, cartSubtotal - cartDiscount))}
                      </span>
                    </div>

                    <button
                      onClick={startCheckoutFlow}
                      className="w-full h-12 mt-4 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-sm font-bold transition"
                    >
                      ادامه فرایند خرید
                    </button>
                  </aside>
                </div>
              )}
            </div>
          </section>
        )}

        {view === 'checkout' && (
          <section className="py-5 lg:py-8">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-5 no-print">
                <div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    SECURE CHECKOUT
                  </div>
                  <h1 className="text-2xl lg:text-[28px] font-extrabold">تکمیل و ثبت سفارش</h1>
                </div>
                <button
                  onClick={() => navigateTo('cart')}
                  className="h-9 px-3.5 rounded-xl border border-[#e9eae5] bg-white text-xs font-semibold"
                >
                  بازگشت به سبد خرید
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 bg-white border border-[#e9eae5] rounded-2xl p-3.5 mb-6 no-print">
                {[
                  { s: 1, label: 'آدرس تحویل' },
                  { s: 2, label: 'روش ارسال' },
                  { s: 3, label: 'بررسی و پرداخت' },
                  { s: 4, label: 'تأیید نهایی' },
                ].map((item) => {
                  const active = chkStep === item.s;
                  const done = chkStep > item.s;
                  return (
                    <div
                      key={item.s}
                      className={`flex flex-col md:flex-row items-center justify-center gap-1.5 text-center text-[11px] md:text-xs ${
                        active
                          ? 'text-[#304b3d] font-bold'
                          : done
                          ? 'text-[#304b3d]'
                          : 'text-[#898d85]'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold border ${
                          active
                            ? 'bg-[#304b3d] border-[#304b3d] text-white'
                            : done
                            ? 'bg-[#eaf0eb] border-transparent text-[#304b3d]'
                            : 'bg-[#f7f8f5] border-[#e9eae5]'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5" /> : faNum(item.s)}
                      </div>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>

              {chkStep === 4 && lastOrder ? (
                <div className="bg-white border border-[#e9eae5] rounded-2xl max-w-xl mx-auto text-center p-8">
                  <div className="w-16 h-16 rounded-full bg-[#eaf0eb] text-[#304b3d] grid place-items-center mx-auto mb-4">
                    <Check className="w-8 h-8" />
                  </div>
                  <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                    ORDER CONFIRMED
                  </div>
                  <h2 className="text-xl font-extrabold mb-2">سفارش شما با موفقیت ثبت شد!</h2>
                  <p className="text-xs text-[#898d85] mb-4">
                    سپاس از خرید شما از سایرا شاپ. جزئیات سفارش در پنل مشتری قابل پیگیری است.
                  </p>
                  <div className="inline-block bg-[#f7f8f5] border border-[#e9eae5] px-5 py-2.5 rounded-xl font-extrabold mb-5">
                    کد پیگیری سفارش: {lastOrder.code}
                  </div>
                  <div className="text-right bg-[#f7f8f5] rounded-2xl p-4 mb-5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#898d85]">مبلغ پرداختی</span>
                      <strong>{toman(lastOrder.total)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#898d85]">روش ارسال</span>
                      <strong>{lastOrder.shippingName}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#898d85] shrink-0">نشانی تحویل</span>
                      <strong className="text-left">{lastOrder.addressText}</strong>
                    </div>
                  </div>
                  <div className="no-print flex flex-wrap justify-center gap-2.5">
                    <button
                      onClick={() => window.print()}
                      className="h-11 px-5 rounded-xl border border-[#e9eae5] text-xs font-bold"
                    >
                      چاپ فاکتور
                    </button>
                    <button
                      onClick={() => {
                        setAccountTab('orders');
                        navigateTo('account');
                      }}
                      className="h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                    >
                      مشاهده در پنل مشتری
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start">
                  <div className="bg-white border border-[#e9eae5] rounded-2xl p-5">
                    {chkStep === 1 && (
                      <>
                        <h3 className="font-bold text-base mb-4">آدرس تحویل سفارش</h3>
                        {addresses.length > 0 && (
                          <div className="mb-4 space-y-2.5">
                            {addresses.map((a) => {
                              const sel = !newAddrMode && selectedAddrId === a.id;
                              return (
                                <div
                                  key={a.id}
                                  onClick={() => {
                                    setSelectedAddrId(a.id);
                                    setNewAddrMode(false);
                                  }}
                                  className={`flex items-center justify-between gap-3 border rounded-2xl p-3.5 cursor-pointer transition ${
                                    sel ? 'border-[#304b3d] bg-[#f5f9f6]' : 'border-[#e9eae5]'
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5">
                                    <MapPin className="w-4 h-4 text-[#304b3d] mt-0.5 shrink-0" />
                                    <div>
                                      <strong className="text-xs block">
                                        {a.title} — {a.name}
                                      </strong>
                                      <span className="text-[11px] text-[#898d85] block">
                                        {a.province}، {a.city}، {a.address}
                                      </span>
                                      <span className="text-[11px] text-[#898d85]">
                                        موبایل: {a.phone} · کد پستی: {a.postal}
                                      </span>
                                    </div>
                                  </div>
                                  <div
                                    className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                                      sel ? 'border-[#304b3d] bg-[#304b3d]' : 'border-gray-300'
                                    }`}
                                  />
                                </div>
                              );
                            })}
                            <button
                              onClick={() => setNewAddrMode((m) => !m)}
                              className="h-9 px-3.5 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                            >
                              {newAddrMode ? 'انتخاب از آدرس‌های ذخیره‌شده' : '+ ثبت آدرس جدید'}
                            </button>
                          </div>
                        )}

                        {newAddrMode && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block text-xs font-semibold mb-1.5">
                                نام و نام خانوادگی گیرنده
                              </label>
                              <input
                                value={chkAddr.name}
                                onChange={(e) => setChkAddr({ ...chkAddr, name: e.target.value })}
                                className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold mb-1.5">شماره موبایل</label>
                              <input
                                dir="ltr"
                                value={chkAddr.phone}
                                onChange={(e) => setChkAddr({ ...chkAddr, phone: e.target.value })}
                                placeholder="09123456789"
                                className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold mb-1.5">استان</label>
                              <input
                                value={chkAddr.province}
                                onChange={(e) => setChkAddr({ ...chkAddr, province: e.target.value })}
                                placeholder="مثلاً تهران"
                                className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold mb-1.5">شهر</label>
                              <input
                                value={chkAddr.city}
                                onChange={(e) => setChkAddr({ ...chkAddr, city: e.target.value })}
                                placeholder="مثلاً تهران"
                                className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-semibold mb-1.5">نشانی کامل</label>
                              <textarea
                                value={chkAddr.address}
                                onChange={(e) => setChkAddr({ ...chkAddr, address: e.target.value })}
                                placeholder="خیابان، کوچه، پلاک، واحد"
                                className="w-full min-h-[84px] border border-[#e9eae5] rounded-xl p-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold mb-1.5">
                                کد پستی ۱۰ رقمی
                              </label>
                              <input
                                dir="ltr"
                                maxLength={10}
                                value={chkAddr.postal}
                                onChange={(e) => setChkAddr({ ...chkAddr, postal: e.target.value })}
                                placeholder="1234567890"
                                className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end mt-5">
                          <button
                            onClick={submitStep1Address}
                            className="h-12 px-6 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                          >
                            ادامه: انتخاب روش ارسال
                          </button>
                        </div>
                      </>
                    )}

                    {chkStep === 2 && (
                      <>
                        <h3 className="font-bold text-base mb-4">انتخاب روش ارسال</h3>
                        <div className="space-y-2.5">
                          {[
                            {
                              id: 'pishtaz' as const,
                              title: 'پست پیشتاز',
                              sub: 'تحویل ۲ تا ۴ روز کاری',
                              costText:
                                cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 'رایگان' : toman(49000),
                              Icon: Truck,
                            },
                            {
                              id: 'express' as const,
                              title: 'ارسال سریع',
                              sub: 'تحویل ۱ تا ۲ روز کاری',
                              costText: toman(85000),
                              Icon: Zap,
                            },
                            {
                              id: 'pickup' as const,
                              title: 'دریافت حضوری از فروشگاه',
                              sub: 'آماده‌سازی در همان روز',
                              costText: 'رایگان',
                              Icon: Store,
                            },
                          ].map((opt) => {
                            const OptIcon = opt.Icon;
                            return (
                              <div
                                key={opt.id}
                                onClick={() => setShipMethod(opt.id)}
                                className={`flex items-center justify-between gap-3 border rounded-2xl p-4 cursor-pointer transition ${
                                  shipMethod === opt.id
                                    ? 'border-[#304b3d] bg-[#f5f9f6]'
                                    : 'border-[#e9eae5]'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center">
                                    <OptIcon className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <strong className="text-xs block">{opt.title}</strong>
                                    <span className="text-[11px] text-[#898d85]">{opt.sub}</span>
                                  </div>
                                </div>
                                <strong className="text-xs text-[#304b3d]">{opt.costText}</strong>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-between mt-6">
                          <button
                            onClick={() => setChkStep(1)}
                            className="h-11 px-5 rounded-xl border border-[#e9eae5] text-xs font-bold"
                          >
                            مرحله قبل
                          </button>
                          <button
                            onClick={() => setChkStep(3)}
                            className="h-12 px-6 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                          >
                            ادامه: بررسی و پرداخت
                          </button>
                        </div>
                      </>
                    )}

                    {chkStep === 3 && (
                      <>
                        <h3 className="font-bold text-base mb-4">انتخاب روش پرداخت</h3>
                        <div className="space-y-2.5 mb-5">
                          <div
                            onClick={() => setPayMethod('online')}
                            className={`flex items-center justify-between border rounded-2xl p-4 cursor-pointer ${
                              payMethod === 'online'
                                ? 'border-[#304b3d] bg-[#f5f9f6]'
                                : 'border-[#e9eae5]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center">
                                <CreditCard className="w-5 h-5" />
                              </div>
                              <div>
                                <strong className="text-xs block">پرداخت آنلاین بانکی (زیبال)</strong>
                                <span className="text-[11px] text-[#898d85]">
                                  درگاه امن پرداخت زیبال
                                </span>
                              </div>
                            </div>
                            <div
                              className={`w-4 h-4 rounded-full border-2 ${
                                payMethod === 'online'
                                  ? 'border-[#304b3d] bg-[#304b3d]'
                                  : 'border-gray-300'
                              }`}
                            />
                          </div>

                          <div
                            onClick={() => setPayMethod('cod')}
                            className={`flex items-center justify-between border rounded-2xl p-4 cursor-pointer ${
                              payMethod === 'cod'
                                ? 'border-[#304b3d] bg-[#f5f9f6]'
                                : 'border-[#e9eae5]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center">
                                <Banknote className="w-5 h-5" />
                              </div>
                              <div>
                                <strong className="text-xs block">پرداخت هنگام تحویل</strong>
                                <span className="text-[11px] text-[#898d85]">
                                  پرداخت با کارت‌خوان در محل تحویل
                                </span>
                              </div>
                            </div>
                            <div
                              className={`w-4 h-4 rounded-full border-2 ${
                                payMethod === 'cod'
                                  ? 'border-[#304b3d] bg-[#304b3d]'
                                  : 'border-gray-300'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="border-t border-[#e9eae5] pt-4 space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#898d85]">گیرنده</span>
                            <strong>{chkAddr.name}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#898d85]">شماره موبایل</span>
                            <strong dir="ltr">{chkAddr.phone}</strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[#898d85] shrink-0">نشانی</span>
                            <strong className="text-left">
                              {chkAddr.province}، {chkAddr.city}، {chkAddr.address}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#898d85]">روش ارسال</span>
                            <strong>{getShippingLabel()}</strong>
                          </div>
                        </div>

                        <div className="flex justify-between mt-6">
                          <button
                            onClick={() => setChkStep(2)}
                            className="h-11 px-5 rounded-xl border border-[#e9eae5] text-xs font-bold"
                          >
                            مرحله قبل
                          </button>
                          <button
                            disabled={submittingOrder}
                            onClick={finalizeOrder}
                            className="h-12 px-6 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold disabled:opacity-50"
                          >
                            {submittingOrder
                              ? 'در حال انتقال به درگاه زیبال...'
                              : payMethod === 'online'
                              ? 'پرداخت آنلاین با زیبال'
                              : 'تأیید و ثبت نهایی سفارش'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <aside className="bg-white border border-[#e9eae5] rounded-2xl p-5 sticky top-24">
                    <h3 className="text-sm font-bold mb-3">خلاصه فاکتور</h3>
                    <div className="flex justify-between text-xs text-[#676c64] my-2.5">
                      <span>تعداد کالا</span>
                      <strong className="text-[#242722]">{faNum(cartCount)} عدد</strong>
                    </div>
                    <div className="flex justify-between text-xs text-[#676c64] my-2.5">
                      <span>جمع محصولات</span>
                      <strong className="text-[#242722]">{toman(cartSubtotal)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-[#676c64] my-2.5">
                      <span>تخفیف</span>
                      <strong className="text-[#304b3d]">{toman(cartDiscount)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-[#676c64] my-2.5">
                      <span>هزینه ارسال</span>
                      <strong className="text-[#242722]">
                        {chkStep === 1
                          ? 'مرحله بعد'
                          : getShippingCost() === 0
                          ? 'رایگان'
                          : toman(getShippingCost())}
                      </strong>
                    </div>
                    <div className="border-t border-[#e9eae5] mt-4 pt-4 flex justify-between items-center font-extrabold">
                      <span className="text-sm">مبلغ نهایی</span>
                      <span className="text-lg text-[#304b3d]">
                        {toman(
                          Math.max(0, cartSubtotal - cartDiscount + (chkStep >= 2 ? getShippingCost() : 0))
                        )}
                      </span>
                    </div>
                  </aside>
                </div>
              )}
            </div>
          </section>
        )}

        {view === 'account' && (
          <section className="py-5 lg:py-8">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
              <div className="mb-5">
                <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                  MY SAIRA ACCOUNT
                </div>
                <h1 className="text-2xl lg:text-[28px] font-extrabold">پنل مشتری</h1>
              </div>

              {!user && accountTab !== 'favorites' ? (
                <div className="bg-white border border-[#e9eae5] rounded-2xl max-w-md mx-auto py-12 px-6 text-center">
                  <h3 className="font-bold text-base mb-1.5">وارد حساب کاربری خود شوید</h3>
                  <p className="text-xs text-[#898d85] mb-5 leading-relaxed">
                    برای مشاهده سفارش‌ها، آدرس‌ها و پیگیری مرسوله‌ها، با شماره موبایل خود وارد شوید.
                  </p>
                  <button
                    onClick={openLoginModal}
                    className="h-12 px-6 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                  >
                    ورود با شماره موبایل
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">
                  <div>
                    <div className="bg-[#304b3d] text-white rounded-[20px] p-5 flex items-center gap-3.5 mb-3.5">
                      <div className="w-12 h-12 rounded-full bg-[#eaf0eb] text-[#304b3d] grid place-items-center text-lg font-extrabold shrink-0">
                        {(user?.name || 'س').trim()[0]}
                      </div>
                      <div className="min-w-0">
                        <strong className="block text-sm truncate">
                          {user?.name || 'کاربر مهمان'}
                        </strong>
                        <span className="text-[11px] text-[#d4e2d7]" dir="ltr">
                          {user?.phone || 'ورود انجام نشده'}
                        </span>
                      </div>
                    </div>

                    <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1 no-scrollbar lg:bg-white lg:border lg:border-[#e9eae5] lg:rounded-2xl lg:p-2.5">
                      {[
                        { id: 'orders' as const, label: 'سفارش‌های من', Icon: Package },
                        { id: 'addresses' as const, label: 'آدرس‌های من', Icon: MapPin },
                        {
                          id: 'favorites' as const,
                          label: `علاقه‌مندی‌ها (${faNum(favorites.length)})`,
                          Icon: Heart,
                        },
                        { id: 'profile' as const, label: 'اطلاعات شخصی', Icon: User },
                        { id: 'support' as const, label: 'پشتیبانی و راهنما', Icon: MessageSquare },
                      ].map((t) => {
                        const TabIcon = t.Icon;
                        return (
                          <button
                            key={t.id}
                            onClick={() => setAccountTab(t.id)}
                            className={`px-3.5 py-2.5 lg:py-3 rounded-xl text-xs font-semibold whitespace-nowrap text-right transition border lg:border-none inline-flex items-center gap-2.5 ${
                              accountTab === t.id
                                ? 'bg-[#eaf0eb] text-[#304b3d] border-[#eaf0eb]'
                                : 'bg-white text-[#585e55] border-[#e9eae5] hover:bg-[#f7f8f5]'
                            }`}
                          >
                            <TabIcon className="w-4 h-4 shrink-0" />
                            <span>{t.label}</span>
                          </button>
                        );
                      })}

                      {user && (
                        <button
                          onClick={() => {
                            setUser(null);
                            showToast('از حساب کاربری خارج شدید');
                            navigateTo('home');
                          }}
                          className="px-3.5 py-2.5 lg:py-3 rounded-xl text-xs font-semibold whitespace-nowrap text-right text-[#c65e53] hover:bg-[#fdf2f1] border lg:border-none border-[#e9eae5] inline-flex items-center gap-2.5"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>خروج از حساب</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    {user && (
                      <div className="grid grid-cols-3 gap-3 mb-5">
                        <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 text-center">
                          <strong className="block text-xl text-[#304b3d]">{faNum(orders.length)}</strong>
                          <span className="text-[11px] text-[#898d85]">کل سفارش‌ها</span>
                        </div>
                        <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 text-center">
                          <strong className="block text-xl text-[#304b3d]">
                            {faNum(orders.filter((o) => o.status !== 'تکمیل شده').length)}
                          </strong>
                          <span className="text-[11px] text-[#898d85]">در حال پردازش / ارسال</span>
                        </div>
                        <div className="bg-white border border-[#e9eae5] rounded-2xl p-4 text-center">
                          <strong className="block text-xl text-[#304b3d]">
                            {faNum(orders.filter((o) => o.status === 'تکمیل شده').length)}
                          </strong>
                          <span className="text-[11px] text-[#898d85]">تکمیل شده</span>
                        </div>
                      </div>
                    )}

                    {accountTab === 'orders' && (
                      <div className="space-y-3">
                        {orders.length === 0 ? (
                          <div className="bg-white border border-[#e9eae5] rounded-2xl p-10 text-center">
                            <p className="text-xs text-[#898d85] mb-4">هنوز سفارشی ثبت نکرده‌اید.</p>
                            <button
                              onClick={() => navigateTo('shop')}
                              className="h-10 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                            >
                              شروع خرید
                            </button>
                          </div>
                        ) : (
                          orders.map((o) => (
                            <div
                              key={o.code}
                              className="bg-white border border-[#e9eae5] rounded-2xl p-4"
                            >
                              <div className="flex justify-between items-center mb-2.5">
                                <strong className="text-xs">{o.code}</strong>
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                    o.status === 'تکمیل شده'
                                      ? 'bg-[#eaf0eb] text-[#304b3d]'
                                      : 'bg-[#fff5ea] text-[#c28b55]'
                                  }`}
                                >
                                  {o.status}
                                </span>
                              </div>
                              <div className="text-xs text-[#898d85] mb-3">
                                {o.date} · {faNum(o.items.length || 1)} قلم کالا
                              </div>
                              <div className="flex justify-between items-center border-t border-[#e9eae5] pt-3">
                                <strong className="text-xs">{toman(o.total)}</strong>
                                <button
                                  onClick={() => setTrackingOrder(o)}
                                  className="h-8 px-3.5 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold"
                                >
                                  جزئیات و پیگیری سفارش
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {accountTab === 'addresses' && (
                      <div className="space-y-3">
                        {addresses.map((a) => (
                          <div
                            key={a.id}
                            className="bg-white border border-[#e9eae5] rounded-2xl p-4"
                          >
                            <div className="flex justify-between items-center mb-1">
                              <strong className="text-xs">{a.title}</strong>
                              <button
                                onClick={() => {
                                  setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                                  showToast('آدرس حذف شد');
                                }}
                                className="text-[11px] text-[#c65e53]"
                              >
                                حذف
                              </button>
                            </div>
                            <p className="text-xs text-[#898d85] mb-1">
                              {a.province}، {a.city}، {a.address}
                            </p>
                            <span className="text-[11px] text-[#898d85]">
                              گیرنده: {a.name} · موبایل: {a.phone} · کد پستی: {a.postal}
                            </span>
                          </div>
                        ))}

                        <div className="bg-white border border-[#e9eae5] rounded-2xl p-5">
                          <h3 className="text-sm font-bold mb-3.5">افزودن آدرس جدید</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              placeholder="عنوان آدرس (مثلاً خانه)"
                              value={newAccAddr.title}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, title: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <input
                              placeholder="نام گیرنده"
                              value={newAccAddr.name}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, name: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <input
                              dir="ltr"
                              placeholder="09123456789"
                              value={newAccAddr.phone}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, phone: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <input
                              placeholder="استان"
                              value={newAccAddr.province}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, province: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <input
                              placeholder="شهر"
                              value={newAccAddr.city}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, city: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <input
                              dir="ltr"
                              maxLength={10}
                              placeholder="کد پستی ۱۰ رقمی"
                              value={newAccAddr.postal}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, postal: e.target.value })
                              }
                              className="h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                            <textarea
                              placeholder="نشانی کامل"
                              value={newAccAddr.address}
                              onChange={(e) =>
                                setNewAccAddr({ ...newAccAddr, address: e.target.value })
                              }
                              className="sm:col-span-2 min-h-[80px] border border-[#e9eae5] rounded-xl p-3.5 text-xs outline-none"
                            />
                          </div>
                          <button
                            onClick={() => {
                              if (Object.values(newAccAddr).some((v) => !v.trim())) {
                                showToast('لطفاً همه فیلدهای آدرس را تکمیل کنید');
                                return;
                              }
                              setAddresses((prev) => [
                                ...prev,
                                { id: Date.now(), ...newAccAddr, isDefault: prev.length === 0 },
                              ]);
                              setNewAccAddr({
                                title: '',
                                name: '',
                                phone: '',
                                province: '',
                                city: '',
                                postal: '',
                                address: '',
                              });
                              showToast('آدرس جدید ثبت شد');
                            }}
                            className="mt-3.5 h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                          >
                            ثبت آدرس
                          </button>
                        </div>
                      </div>
                    )}

                    {accountTab === 'favorites' && (
                      <div>
                        {favorites.length === 0 ? (
                          <div className="bg-white border border-[#e9eae5] rounded-2xl p-10 text-center">
                            <p className="text-xs text-[#898d85] mb-4">
                              لیست علاقه‌مندی‌های شما خالی است.
                            </p>
                            <button
                              onClick={() => navigateTo('shop')}
                              className="h-10 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                            >
                              مشاهده محصولات
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {products
                              .filter((p) => favorites.includes(p.id))
                              .map((p) => (
                                <ProductCard
                                  key={p.id}
                                  product={p}
                                  isFav={true}
                                  onToggleFav={toggleFav}
                                  onOpenDetail={openDetail}
                                />
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {accountTab === 'profile' && user && (
                      <div className="bg-white border border-[#e9eae5] rounded-2xl p-5">
                        <h3 className="text-sm font-bold mb-4">ویرایش اطلاعات شخصی</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-semibold mb-1.5">
                              نام و نام خانوادگی
                            </label>
                            <input
                              value={profForm.name}
                              onChange={(e) => setProfForm({ ...profForm, name: e.target.value })}
                              className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold mb-1.5">شماره موبایل</label>
                            <input
                              dir="ltr"
                              value={profForm.phone}
                              readOnly
                              className="w-full h-11 border border-[#e9eae5] bg-[#f7f8f5] rounded-xl px-3.5 text-xs outline-none"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold mb-1.5">
                              ایمیل (اختیاری)
                            </label>
                            <input
                              dir="ltr"
                              value={profForm.email}
                              onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                              className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            if (!profForm.name.trim()) {
                              showToast('نام و نام خانوادگی را وارد کنید');
                              return;
                            }
                            setUser({
                              ...user,
                              name: profForm.name.trim(),
                              email: profForm.email.trim(),
                            });
                            showToast('اطلاعات شخصی ذخیره شد');
                          }}
                          className="mt-4 h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                        >
                          ذخیره تغییرات
                        </button>
                      </div>
                    )}

                    {accountTab === 'support' && (
                      <div className="bg-white border border-[#e9eae5] rounded-2xl p-5">
                        <h3 className="text-sm font-bold mb-1.5">پشتیبانی و ارسال تیکت</h3>
                        <p className="text-xs text-[#898d85] mb-4">
                          پاسخ‌گویی همه‌روزه (شنبه تا پنجشنبه، ۹ تا ۱۸) — وب‌سایت: sairashop.ir
                        </p>
                        <div className="space-y-3">
                          <input
                            placeholder="موضوع پیام (مثلاً پیگیری سفارش)"
                            value={supportForm.subject}
                            onChange={(e) =>
                              setSupportForm({ ...supportForm, subject: e.target.value })
                            }
                            className="w-full h-11 border border-[#e9eae5] rounded-xl px-3.5 text-xs outline-none"
                          />
                          <textarea
                            placeholder="پیام خود را بنویسید..."
                            value={supportForm.message}
                            onChange={(e) =>
                              setSupportForm({ ...supportForm, message: e.target.value })
                            }
                            className="w-full min-h-[96px] border border-[#e9eae5] rounded-xl p-3.5 text-xs outline-none"
                          />
                          <button
                            onClick={() => {
                              if (!supportForm.subject.trim() || !supportForm.message.trim()) {
                                showToast('موضوع و متن پیام را وارد کنید');
                                return;
                              }
                              setSupportForm({ subject: '', message: '' });
                              showToast(
                                'پیام شما ثبت شد. همکاران سایرا شاپ به زودی پاسخ می‌دهند.'
                              );
                            }}
                            className="h-11 px-5 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
                          >
                            ارسال پیام به پشتیبانی
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="bg-[#202b24] text-white mt-16 pt-12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pb-10">
            <div>
              <div className="text-xl font-extrabold mb-3">سایرا شاپ · SAIRA SHOP</div>
              <p className="text-xs text-[#aeb8b0] leading-loose max-w-xs">
                ما در سایرا شاپ باور داریم انتخاب‌های ساده و باکیفیت، تفاوت‌های بزرگی در استایل روزمره می‌سازند.
              </p>
            </div>
            <div>
              <div className="text-sm font-bold mb-3.5">دسترسی سریع</div>
              <div className="flex flex-col gap-2.5 text-xs text-[#aeb8b0]">
                <button onClick={() => navigateTo('home')} className="text-right hover:text-white">
                  صفحه اصلی
                </button>
                <button
                  onClick={() => openCategoryShop('همه محصولات')}
                  className="text-right hover:text-white"
                >
                  همه محصولات
                </button>
                <a href="/magazine" className="text-right hover:text-white">
                  مجله سایرا
                </a>
                <button onClick={() => navigateTo('cart')} className="text-right hover:text-white">
                  سبد خرید
                </button>
                <button
                  onClick={() => (user ? navigateTo('account') : openLoginModal())}
                  className="text-right hover:text-white"
                >
                  پنل مشتری
                </button>
              </div>
            </div>
            <div>
              <div className="text-sm font-bold mb-3.5">دسته‌بندی‌ها</div>
              <div className="flex flex-col gap-2.5 text-xs text-[#aeb8b0]">
                {categories
                  .filter((c) => c.slug !== 'all')
                  .slice(0, 4)
                  .map((c) => (
                    <button
                      key={c.slug}
                      onClick={() => openCategoryShop(c.title)}
                      className="text-right hover:text-white"
                    >
                      {c.title}
                    </button>
                  ))}
              </div>
            </div>
            <div>
              <div className="text-sm font-bold mb-3.5">پشتیبانی و اعتماد</div>
              <div className="flex flex-col gap-2.5 text-xs text-[#aeb8b0]">
                <span>وب‌سایت: www.SairaShop.ir</span>
                <span>پشتیبانی و پیگیری سفارش‌ها از طریق پیامک</span>
                <span>شنبه تا پنجشنبه، ۹ تا ۱۸</span>
              </div>
              <div className="flex gap-2.5 mt-4">
                <div className="bg-white text-[#304b3d] rounded-xl px-3.5 py-2.5 text-[11px] font-bold inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>ضمانت اصالت</span>
                </div>
                <div className="bg-white text-[#304b3d] rounded-xl px-3.5 py-2.5 text-[11px] font-bold inline-flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>پرداخت امن زیبال</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 py-4 flex flex-wrap justify-between gap-2 text-[11px] text-[#93a196]">
            <span>© ۱۴۰۵ فروشگاه اینترنتی سایرا شاپ (sairashop.ir) — تمامی حقوق محفوظ است.</span>
            <span>طراحی و توسعه اختصاصی</span>
          </div>
        </div>
      </footer>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 h-[calc(68px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-white/95 backdrop-blur-md border-t border-[#e9eae5] grid grid-cols-5 items-center">
        <button
          onClick={() => navigateTo('home')}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] h-full ${
            view === 'home' ? 'text-[#304b3d] font-bold' : 'text-[#8b9088]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>خانه</span>
        </button>

        <button
          onClick={() => navigateTo('shop')}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] h-full ${
            view === 'shop' ? 'text-[#304b3d] font-bold' : 'text-[#8b9088]'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span>فروشگاه</span>
        </button>

        <button
          onClick={() => navigateTo('cart')}
          className={`relative flex flex-col items-center justify-center gap-1 text-[10px] h-full ${
            view === 'cart' ? 'text-[#304b3d] font-bold' : 'text-[#8b9088]'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>سبد خرید</span>
          {cartCount > 0 && (
            <span className="absolute top-2 right-[calc(50%-18px)] min-w-[16px] h-4 px-1 rounded-full bg-[#304b3d] text-white text-[9px] font-bold grid place-items-center">
              {faNum(cartCount)}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setAccountTab('favorites');
            navigateTo('account');
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] h-full ${
            view === 'account' && accountTab === 'favorites'
              ? 'text-[#304b3d] font-bold'
              : 'text-[#8b9088]'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>علاقه‌مندی</span>
        </button>

        <button
          onClick={() => (user ? navigateTo('account') : openLoginModal())}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] h-full ${
            view === 'account' && accountTab !== 'favorites'
              ? 'text-[#304b3d] font-bold'
              : 'text-[#8b9088]'
          }`}
        >
          <User className="w-5 h-5" />
          <span>حساب من</span>
        </button>
      </nav>

      {/* MODAL: PRODUCT DETAIL */}
      {detailProduct && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailProduct(null);
          }}
          className="fixed inset-0 bg-[#141c16]/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] w-full max-w-[900px] max-h-[90dvh] overflow-y-auto relative shadow-2xl">
            <button
              onClick={() => setDetailProduct(null)}
              aria-label="بستن"
              className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-white/90 border border-[#e9eae5] grid place-items-center z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="bg-[#f2f3ef] p-4 flex flex-col gap-2.5">
                <img
                  src={detailImg || detailProduct.image}
                  alt={detailProduct.name}
                  onError={(e) => handleImgFallback(e, '/uploads/pic/hero.webp')}
                  className="w-full aspect-[4/4.2] object-cover rounded-2xl"
                />
              </div>

              <div className="p-6 md:p-8">
                <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase">
                  {detailProduct.category}
                </div>
                <h2 className="text-xl font-extrabold my-1.5">{detailProduct.name}</h2>

                <div className="inline-flex items-center gap-1 text-xs text-[#b28d48] mb-2">
                  <Star className="w-4 h-4 fill-[#b28d48]" />
                  <strong>{detailProduct.rating}</strong>
                  <span className="text-[#898d85]">از ۵</span>
                </div>

                <div className="flex items-center gap-2.5 my-3">
                  <strong className="text-xl text-[#304b3d] font-extrabold">
                    {toman(detailProduct.price)}
                  </strong>
                  {detailProduct.oldPrice > detailProduct.price && (
                    <span className="text-xs text-[#a6aaa2] line-through">
                      {toman(detailProduct.oldPrice)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#898d85] leading-loose mb-5">{detailProduct.desc}</p>

                <div className="mb-4">
  <div className="flex justify-between items-center text-xs mb-2">
    <strong>انتخاب سایز</strong>
    <div className="flex items-center gap-2">
      <span className="text-[#898d85]">{detailSize || 'انتخاب نشده'}</span>
      <button
        type="button"
        onClick={() => {
          setSizeGuideTab(detectSizeGuideTab(detailProduct));
          setSizeGuideOpen(true);
        }}
        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#304b3d] hover:underline"
      >
        <Ruler className="w-3.5 h-3.5" />
        راهنمای سایز
      </button>
    </div>
  </div>
                  <div className="flex flex-wrap gap-2">
                    {detailProduct.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setDetailSize(s)}
                        className={`min-w-[44px] h-9 px-3 border rounded-xl text-xs font-bold transition ${
                          detailSize === s
                            ? 'bg-[#304b3d] border-[#304b3d] text-white'
                            : 'bg-white border-[#e9eae5]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-5">
                  <div className="flex justify-between text-xs mb-2">
                    <strong>انتخاب رنگ</strong>
                    <span className="text-[#898d85]">{detailColor || 'انتخاب نشده'}</span>
                  </div>
                  <div className="flex gap-2.5 items-center">
                    {detailProduct.colors.map((c) => (
                      <button
                        key={c.name}
                        onClick={() => setDetailColor(c.name)}
                        title={c.name}
                        className={`w-8 h-8 rounded-full border-2 p-0.5 grid place-items-center ${
                          detailColor === c.name ? 'border-[#304b3d]' : 'border-transparent'
                        }`}
                      >
                        <span
                          className="w-full h-full rounded-full border border-black/15"
                          style={{ background: c.hex }}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between mb-5">
                  <strong className="text-xs">تعداد</strong>
                  <div className="inline-flex items-center border border-[#e9eae5] rounded-xl h-9">
                    <button
                      onClick={() => setDetailQty((q) => Math.min(10, q + 1))}
                      className="w-8 h-8 grid place-items-center text-base"
                    >
                      +
                    </button>
                    <span className="min-w-[26px] text-center font-bold text-xs">
                      {faNum(detailQty)}
                    </span>
                    <button
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 grid place-items-center text-base"
                    >
                      −
                    </button>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    disabled={!detailSize || !detailColor}
                    onClick={addDetailToCart}
                    className="flex-1 h-12 rounded-xl bg-[#304b3d] disabled:opacity-45 text-white text-xs font-bold"
                  >
                    {detailSize && detailColor
                      ? 'افزودن به سبد خرید'
                      : 'ابتدا سایز و رنگ را انتخاب کنید'}
                  </button>
                  <button
                    onClick={(e) => toggleFav(e, detailProduct.id)}
                    aria-label="علاقه‌مندی"
                    className={`w-12 h-12 rounded-xl border border-[#e9eae5] grid place-items-center ${
                      favorites.includes(detailProduct.id) ? 'text-[#c65e53]' : ''
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favorites.includes(detailProduct.id) ? 'fill-[#c65e53]' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: OTP LOGIN */}
      {authOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthOpen(false);
          }}
          className="fixed inset-0 bg-[#141c16]/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] w-full max-w-[440px] overflow-hidden relative shadow-2xl">
            <button
              onClick={() => setAuthOpen(false)}
              aria-label="بستن"
              className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-white/90 border border-[#e9eae5] grid place-items-center z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <div
              className="h-36 p-5 text-white flex flex-col justify-end bg-cover bg-center"
              style={{
                backgroundImage:
                  "linear-gradient(0deg, rgba(24, 44, 34, 0.90), rgba(24, 44, 34, 0.25)), url('/uploads/pic/hero.webp')",
              }}
            >
              <div className="text-[10px] font-bold tracking-[1.6px] text-[#d6e3d8] uppercase">
                YOUR STYLE, YOUR STORY
              </div>
              <strong className="text-lg">به دنیای سایرا شاپ خوش آمدید</strong>
            </div>

            <div className="p-6">
              {authStep === 1 ? (
                <>
                  <h2 className="text-lg font-extrabold mb-1.5">ورود یا ثبت‌نام</h2>
                  <p className="text-xs text-[#898d85] mb-5 leading-relaxed">
                    برای دسترسی به پنل مشتری و پیگیری سفارش‌ها، شماره موبایل خود را وارد کنید.
                  </p>
                  <div className="mb-3">
                    <label className="block text-xs font-semibold mb-1.5">شماره موبایل</label>
                    <div className="flex items-center border border-[#e9eae5] rounded-xl h-12 px-3.5 focus-within:border-[#304b3d]">
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={11}
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="09123456789"
                        className="flex-1 outline-none text-left text-sm px-2"
                        dir="ltr"
                      />
                      <span
                        className="text-xs text-[#898d85] font-semibold border-r border-[#e9eae5] pr-3"
                        dir="ltr"
                      >
                        +98
                      </span>
                    </div>
                  </div>

                  {authError && <p className="text-xs text-[#c65e53] mb-3">{authError}</p>}

                  <button
                    disabled={authLoading}
                    onClick={handleSendOtp}
                    className="w-full h-12 rounded-xl bg-[#304b3d] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {authLoading ? 'در حال ارسال پیامک...' : 'دریافت کد تأیید پیامکی'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setAuthStep(1);
                      setAuthError('');
                    }}
                    className="h-8 px-3 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-xs font-bold mb-3"
                  >
                    ویرایش شماره
                  </button>
                  <h2 className="text-lg font-extrabold mb-1">کد تأیید ۵ رقمی</h2>
                  <p className="text-xs text-[#898d85] mb-4">
                    کد ارسال‌شده به <strong dir="ltr">{authPhone}</strong> را وارد کنید.
                  </p>

                  <div className="flex gap-2 my-4" dir="ltr">
                    {otpDigits.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        maxLength={1}
                        inputMode="numeric"
                        value={d}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 1);
                          const copy = [...otpDigits];
                          copy[i] = val;
                          setOtpDigits(copy);
                          if (val && i < 4) otpRefs.current[i + 1]?.focus();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !otpDigits[i] && i > 0) {
                            otpRefs.current[i - 1]?.focus();
                          }
                        }}
                        className="flex-1 min-w-0 h-12 border border-[#e9eae5] rounded-xl text-center text-xl font-bold outline-none focus:border-[#304b3d]"
                      />
                    ))}
                  </div>

                  {authError && <p className="text-xs text-[#c65e53] mb-3">{authError}</p>}

                  <button
                    disabled={authLoading}
                    onClick={handleVerifyOtp}
                    className="w-full h-12 rounded-xl bg-[#304b3d] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {authLoading ? 'در حال بررسی...' : 'تأیید و ورود به حساب'}
                  </button>

                  <div className="text-center mt-3.5 text-xs">
                    <button
                      disabled={otpSeconds > 0 || authLoading}
                      onClick={handleSendOtp}
                      className="text-[#304b3d] font-bold disabled:opacity-50"
                    >
                      {otpSeconds > 0
                        ? `ارسال مجدد تا ${faNum(otpSeconds)} ثانیه دیگر`
                        : 'ارسال مجدد کد تأیید'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ORDER TRACKING */}
      {trackingOrder && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setTrackingOrder(null);
          }}
          className="fixed inset-0 bg-[#141c16]/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] w-full max-w-[560px] p-6 relative shadow-2xl">
            <button
              onClick={() => setTrackingOrder(null)}
              aria-label="بستن"
              className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-white border border-[#e9eae5] grid place-items-center"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase">
              ORDER TRACKING
            </div>
            <h3 className="text-base font-extrabold mb-1">سفارش {trackingOrder.code}</h3>
            <span className="text-[11px] text-[#898d85]">
              تاریخ: {trackingOrder.date} · وضعیت: {trackingOrder.status}
            </span>

            <div className="grid grid-cols-4 gap-2 my-5 text-center text-[11px]">
              {['ثبت سفارش', 'آماده‌سازی', 'ارسال شده', 'تحویل به مشتری'].map((st, idx) => {
                const done = idx + 1 <= trackingOrder.stage;
                return (
                  <div
                    key={st}
                    className={done ? 'text-[#304b3d] font-bold' : 'text-[#898d85]'}
                  >
                    <div
                      className={`w-7 h-7 rounded-full mx-auto mb-1.5 grid place-items-center border ${
                        done
                          ? 'bg-[#304b3d] border-[#304b3d] text-white'
                          : 'bg-[#f7f8f5] border-[#e9eae5]'
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5" /> : faNum(idx + 1)}
                    </div>
                    <span>{st}</span>
                  </div>
                );
              })}
            </div>

            <div className="bg-[#f7f8f5] rounded-xl p-3.5 mb-4 space-y-1.5 text-xs">
              {trackingOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {it.name} {it.size ? `(${it.size})` : ''} × {faNum(it.qty)}
                  </span>
                  <strong>{toman(it.price * it.qty)}</strong>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#898d85]">نشانی ارسال</span>
              <strong className="max-w-[65%] text-left">{trackingOrder.addressText}</strong>
            </div>
            <div className="border-t border-[#e9eae5] pt-3 flex justify-between font-extrabold">
              <span className="text-sm">مبلغ کل</span>
              <span className="text-base text-[#304b3d]">{toman(trackingOrder.total)}</span>
            </div>
          </div>
        </div>
      )}

      {/* MINI-CART DRAWER */}
      {miniCartOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMiniCartOpen(false);
          }}
          className="fixed inset-0 bg-[#141c16]/45 z-[85]"
        >
          <aside className="fixed top-0 left-0 bottom-0 w-full max-w-[410px] bg-white flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#e9eae5] flex items-center justify-between">
              <strong className="text-base">سبد خرید شما</strong>
              <button
                onClick={() => setMiniCartOpen(false)}
                aria-label="بستن"
                className="w-8 h-8 rounded-full border border-[#e9eae5] grid place-items-center text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#e9eae5]">
              {cart.length === 0 ? (
                <p className="text-center text-xs text-[#898d85] py-12">سبد خرید شما خالی است.</p>
              ) : (
                cart.map((item, idx) => {
                  const p = products.find((x) => x.id === item.productId) || FALLBACK_PRODUCTS[0];
                  return (
                    <div key={idx} className="flex gap-3 py-3.5 first:pt-0">
                      <img
                        src={p.image}
                        alt={p.name}
                        onError={(e) => handleImgFallback(e)}
                        className="w-[72px] h-[78px] object-cover rounded-xl"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs mb-1">{p.name}</div>
                        <div className="text-[11px] text-[#898d85]">
                          سایز: {item.size} · رنگ: {item.color} · تعداد: {faNum(item.qty)}
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <strong className="text-xs">{toman(p.price * item.qty)}</strong>
                          <button
                            onClick={() => removeCartItem(idx)}
                            className="text-[11px] text-[#c65e53]"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-4 border-t border-[#e9eae5] bg-[#fcfcfa]">
              {cart.length > 0 && (
                <div className="flex justify-between mb-3.5 font-bold text-sm">
                  <span>جمع محصولات</span>
                  <span className="text-[#304b3d]">{toman(cartSubtotal)}</span>
                </div>
              )}
              <button
                onClick={() => {
                  setMiniCartOpen(false);
                  navigateTo(cart.length > 0 ? 'cart' : 'shop');
                }}
                className="w-full h-11 rounded-xl bg-[#304b3d] text-white text-xs font-bold"
              >
                {cart.length > 0 ? 'مشاهده سبد و تسویه حساب' : 'مشاهده محصولات'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-7 left-1/2 -translate-x-1/2 bg-[#22382d] text-white px-5 py-3 rounded-xl text-xs font-medium shadow-xl z-[120] max-w-[calc(100vw-32px)] text-center">
          {toastMsg}
        </div>
      )}
            <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        defaultTab={sizeGuideTab}
      />
    </div>
  );
  
}

function ProductCard({
  product,
  isFav,
  onToggleFav,
  onOpenDetail,
}: {
  product: ProductItem;
  isFav: boolean;
  onToggleFav: (e: React.MouseEvent, id: number) => void;
  onOpenDetail: (p: ProductItem) => void;
}) {
  const discPct =
    product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  return (
    <article
      onClick={() => onOpenDetail(product)}
      className="bg-white border border-[#e9eae5] rounded-2xl overflow-hidden cursor-pointer hover:-translate-y-1 hover:shadow-lg transition flex flex-col group"
    >
      <div className="relative aspect-[4/4.4] bg-[#eff0ec] overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={(e) => handleImgFallback(e)}
          className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
        />
        {discPct > 0 && (
          <span className="absolute top-2.5 right-2.5 bg-white/95 text-[#304b3d] px-2.5 py-1 rounded-full text-[10px] font-bold">
            {faNum(discPct)}٪ تخفیف
          </span>
        )}
        <button
          onClick={(e) => onToggleFav(e, product.id)}
          aria-label="علاقه‌مندی"
          className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-white/95 grid place-items-center transition hover:scale-105 ${
            isFav ? 'text-[#c65e53]' : 'text-[#72776f]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-[#c65e53]' : ''}`} />
        </button>
        <div className="hidden lg:block absolute bottom-2.5 inset-x-2.5 bg-white/95 text-[#304b3d] text-center py-2 rounded-xl text-xs font-bold opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition">
          مشاهده و انتخاب سایز
        </div>
      </div>

      <div className="p-3 md:p-4 flex flex-col flex-1">
        <div className="text-[10px] text-[#898d85] mb-1">{product.category}</div>
        <div className="text-[13px] font-bold mb-2.5 line-clamp-2 leading-snug">
          {product.name}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <div className="text-[13px] font-extrabold">{toman(product.price)}</div>
            {product.oldPrice > product.price && (
              <div className="text-[10px] text-[#a6aaa2] line-through">
                {toman(product.oldPrice)}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-2.5 h-2.5 rounded-full border border-black/15"
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function normalizeCategories(raw: any): CategoryItem[] {
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      list = null;
    }
  }
  if (!Array.isArray(list) || !list.length) return DEFAULT_CATEGORIES;
  return list.map((c: any, idx: number) => ({
    slug: c.slug || `cat-${idx}`,
    title: c.title || c.name || 'دسته‌بندی',
    image: c.image || '/uploads/pic/logo.webp',
  }));
}

function normalizeProducts(raw: any): ProductItem[] {
  if (!Array.isArray(raw) || !raw.length) return FALLBACK_PRODUCTS;
  return raw.map((p: any, idx: number) => {
    // ---- سایزها از sizes_json یا sizes ----
    let sizes: string[] = ['S', 'M', 'L', 'XL'];
    const rawSizes = p.sizes_json ?? p.sizes;
    if (Array.isArray(rawSizes) && rawSizes.length) {
      sizes = rawSizes;
    } else if (typeof rawSizes === 'string') {
      try {
        const parsed = JSON.parse(rawSizes);
        if (Array.isArray(parsed) && parsed.length) sizes = parsed;
      } catch {}
    }

    // ---- رنگ‌ها از colors_json یا colors ----
    let colors: ProductColor[] = [
      { name: 'مشکی', hex: '#242524' },
      { name: 'سبز', hex: '#304b3d' },
    ];
    const rawColors = p.colors_json ?? p.colors;
    if (Array.isArray(rawColors) && rawColors.length) {
      colors = rawColors.map((c: any) =>
        typeof c === 'string'
          ? { name: c, hex: '#304b3d' }
          : { name: c.name || c.color || String(c), hex: c.hex || '#304b3d' }
      );
    } else if (typeof rawColors === 'string') {
      try {
        const parsed = JSON.parse(rawColors);
        if (Array.isArray(parsed) && parsed.length) {
          colors = parsed.map((c: any) =>
            typeof c === 'string'
              ? { name: c, hex: '#304b3d' }
              : { name: c.name || c.color || String(c), hex: c.hex || '#304b3d' }
          );
        }
      } catch {}
    }

    // ---- تصویر اصلی از images آرایه، images_json یا image_url ----
    let image = p.image_url || p.image || '/uploads/pic/hero.webp';
    if (Array.isArray(p.images) && p.images[0]) {
      image = p.images[0];
    } else if (typeof p.images_json === 'string') {
      try {
        const parsed = JSON.parse(p.images_json);
        if (Array.isArray(parsed) && parsed[0]) image = parsed[0];
      } catch {}
    }

    return {
      id: Number(p.id || idx + 1),
      name: p.title || p.name || 'محصول سایرا شاپ',
      category: p.category || 'پوشاک',
      price: Number(p.price || 0),
      oldPrice: Number(p.old_price || p.oldPrice || 0),
      image,
      colors,
      sizes,
      popular: Number(p.sales_count || p.popular || 80 - idx),
      newest: Number(p.id || idx + 1),
      rating: '۴.۹',
      desc:
        p.short_desc ||
        p.description ||
        p.desc ||
        'محصول باکیفیت از کالکشن سایرا شاپ با دوخت و طراحی استاندارد.',
    };
  });
}