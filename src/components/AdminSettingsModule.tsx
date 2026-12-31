'use client';

import React, { useEffect, useState } from 'react';
import { Save, Bell, Settings as SettingsIcon } from 'lucide-react';

interface SettingsData {
  site_name?: string;
  topbar_text?: string;
  reservation_expiry_minutes?: number;
  free_shipping_threshold?: number;
  popup_enabled?: boolean;
  popup_title?: string;
  popup_body?: string;
  popup_image?: string;
  popup_cta_text?: string;
  popup_cta_url?: string;
  popup_frequency?: 'session' | 'day' | 'always';
  popup_delay_seconds?: number;
}

export default function AdminSettingsModule() {
  const [settings, setSettings] = useState<SettingsData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/settings', {
          credentials: 'include',
          cache: 'no-store',
        });
        const data = await res.json();
        if (cancel) return;
        if (!res.ok || data?.ok === false) {
          setError(data?.error || 'خطا در دریافت تنظیمات');
        } else {
          setSettings(data?.settings || data?.data?.settings || {});
        }
      } catch {
        if (!cancel) setError('خطا در ارتباط با سرور');
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  function update<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    setSettings((p) => ({ ...p, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {};
      const keys: (keyof SettingsData)[] = [
        'site_name', 'topbar_text', 'reservation_expiry_minutes',
        'free_shipping_threshold', 'popup_enabled', 'popup_title',
        'popup_body', 'popup_image', 'popup_cta_text', 'popup_cta_url',
        'popup_frequency', 'popup_delay_seconds',
      ];
      keys.forEach((k) => {
        if (settings[k] !== undefined) payload[k] = settings[k];
      });

      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data?.ok === false) {
        setError(data?.error || 'خطا در ذخیره');
      } else {
        showToast('تنظیمات ذخیره شد');
        if (data?.settings) setSettings(data.settings);
      }
    } catch {
      setError('خطا در ارتباط با سرور');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-xs text-[#929991]">در حال بارگذاری...</div>;
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="bg-[#fff0ee] border border-[#f5c9c3] text-[#b85f54] rounded-2xl p-4 text-xs">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
        <div className="flex items-center gap-2 text-xs font-extrabold mb-4 pb-3 border-b border-[#e8ece7]">
          <SettingsIcon className="w-4 h-4 text-[#304b3d]" />
          <span>تنظیمات عمومی</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold mb-1.5">نام سایت</label>
            <input
              type="text"
              value={settings.site_name || ''}
              onChange={(e) => update('site_name', e.target.value)}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1.5">متن نوار بالا</label>
            <input
              type="text"
              value={settings.topbar_text || ''}
              onChange={(e) => update('topbar_text', e.target.value)}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1.5">
              مدت انقضای رزرو (دقیقه)
              <span className="text-[#929991] font-normal mr-1">— پیش‌فرض ۲۰</span>
            </label>
            <input
              type="number"
              min={1}
              max={1440}
              value={settings.reservation_expiry_minutes ?? 20}
              onChange={(e) => update('reservation_expiry_minutes', Number(e.target.value))}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
        <div className="flex items-center gap-2 text-xs font-extrabold mb-4 pb-3 border-b border-[#e8ece7]">
          <Bell className="w-4 h-4 text-[#304b3d]" />
          <span>پاپ‌آپ اعلان</span>
        </div>
        <div className="space-y-3.5">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={!!settings.popup_enabled}
              onChange={(e) => update('popup_enabled', e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-xs font-bold">فعال‌سازی پاپ‌آپ</span>
          </label>

          {settings.popup_enabled && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">عنوان پاپ‌آپ</label>
                  <input
                    type="text"
                    value={settings.popup_title || ''}
                    onChange={(e) => update('popup_title', e.target.value)}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                    placeholder="مثلاً: کد تخفیف ویژه"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">متن دکمه (CTA)</label>
                  <input
                    type="text"
                    value={settings.popup_cta_text || ''}
                    onChange={(e) => update('popup_cta_text', e.target.value)}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                    placeholder="مثلاً: مشاهده تخفیف‌ها"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">لینک دکمه</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settings.popup_cta_url || ''}
                    onChange={(e) => update('popup_cta_url', e.target.value)}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                    placeholder="/magazine یا https://..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">آدرس تصویر (اختیاری)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settings.popup_image || ''}
                    onChange={(e) => update('popup_image', e.target.value)}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                    placeholder="/uploads/pic/hero.webp"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">فرکانس نمایش</label>
                  <select
                    value={settings.popup_frequency || 'session'}
                    onChange={(e) => update('popup_frequency', e.target.value as 'session' | 'day' | 'always')}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 text-xs outline-none focus:border-[#304b3d]"
                  >
                    <option value="session">یک بار در هر نشست</option>
                    <option value="day">روزی یک بار</option>
                    <option value="always">هر بار</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1.5">
                    تأخیر نمایش (ثانیه)
                    <span className="text-[#929991] font-normal mr-1">— ۰ = بلافاصله</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={settings.popup_delay_seconds ?? 0}
                    onChange={(e) => update('popup_delay_seconds', Number(e.target.value))}
                    className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1.5">متن پاپ‌آپ</label>
                <textarea
                  value={settings.popup_body || ''}
                  onChange={(e) => update('popup_body', e.target.value)}
                  className="w-full min-h-[90px] border border-[#e8ece7] bg-[#fcfcfa] rounded-xl p-3 text-xs outline-none focus:border-[#304b3d]"
                  placeholder="متن پیام..."
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="h-11 px-6 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-[#242b26] text-white text-xs px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}