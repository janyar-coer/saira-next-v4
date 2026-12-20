'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';

interface ArticleSectionForm {
  heading: string;
  body: string;
  tip: string;
}

interface MagazineArticleForm {
  id?: number;
  slug: string;
  title: string;
  category_slug: string;
  excerpt: string;
  cover_image: string;
  cover_alt: string;
  author_name: string;
  read_time: number;
  published_at: string;
  seo_title: string;
  seo_description: string;
  related_product_category: string;
  is_published: number;
  sections: ArticleSectionForm[];
}

const CATEGORY_TITLES: Record<string, string> = {
  'buying-guide': 'راهنمای خرید و سایز',
  'style-guide': 'استایل و ست کردن',
  'fashion-news': 'اخبار مد و فشن',
};

const emptyArticleForm = (): MagazineArticleForm => ({
  slug: '',
  title: '',
  category_slug: 'style-guide',
  excerpt: '',
  cover_image: '/uploads/pic/hero.webp',
  cover_alt: '',
  author_name: 'تحریریه سایرا شاپ',
  read_time: 5,
  published_at: new Date().toISOString().slice(0, 10),
  seo_title: '',
  seo_description: '',
  related_product_category: 'زنانه',
  is_published: 1,
  sections: [{ heading: '', body: '', tip: '' }],
});

const faNum = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('fa-IR');

export default function AdminMagazineModule({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) {
  const notify = (msg: string) => {
    if (onNotify) onNotify(msg);
    else console.log('[Magazine]', msg);
  };

  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<MagazineArticleForm>(emptyArticleForm);

  async function fetchArticles() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/magazine', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.articles)) {
        setArticles(data.articles);
      } else {
        notify(data.error || 'خطا در دریافت لیست مقالات');
      }
    } catch {
      notify('خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startCreateNew() {
    setEditingId(null);
    setForm(emptyArticleForm());
  }

  function startEdit(art: any) {
    setEditingId(Number(art.id));
    setForm({
      id: Number(art.id),
      slug: art.slug || '',
      title: art.title || '',
      category_slug: art.category_slug || 'style-guide',
      excerpt: art.excerpt || '',
      cover_image: art.cover_image || '/uploads/pic/hero.webp',
      cover_alt: art.cover_alt || '',
      author_name: art.author_name || 'تحریریه سایرا شاپ',
      read_time: Number(art.read_time || 5),
      published_at: art.published_at || new Date().toISOString().slice(0, 10),
      seo_title: art.seo_title || '',
      seo_description: art.seo_description || '',
      related_product_category: art.related_product_category || 'همه محصولات',
      is_published: art.is_published === 0 ? 0 : 1,
      sections:
        Array.isArray(art.sections) && art.sections.length > 0
          ? art.sections.map((s: any) => ({
              heading: s.heading || '',
              body: s.body || '',
              tip: s.tip || '',
            }))
          : [{ heading: '', body: '', tip: '' }],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id: number) {
    if (!confirm('این مقاله از مجله سایرا حذف شود؟')) return;
    try {
      const res = await fetch(`/api/admin/magazine?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        notify('مقاله با موفقیت حذف شد');
        if (editingId === id) startCreateNew();
        await fetchArticles();
      } else {
        notify(data.error || 'خطا در حذف مقاله');
      }
    } catch {
      notify('خطا در ارتباط با سرور');
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/seller/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.ok && data.url) {
        setForm((prev) => ({ ...prev, cover_image: data.url }));
        notify('تصویر شاخص مقاله آپلود شد');
      } else {
        notify(data.error || 'خطا در آپلود تصویر');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function updateSection(idx: number, field: keyof ArticleSectionForm, val: string) {
    setForm((prev) => {
      const copy = [...prev.sections];
      copy[idx] = { ...copy[idx], [field]: val };
      return { ...prev, sections: copy };
    });
  }

  function addSectionRow() {
    setForm((prev) => ({
      ...prev,
      sections: [...prev.sections, { heading: '', body: '', tip: '' }],
    }));
  }

  function removeSectionRow(idx: number) {
    setForm((prev) => {
      if (prev.sections.length <= 1) return prev;
      return {
        ...prev,
        sections: prev.sections.filter((_, i) => i !== idx),
      };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.excerpt.trim()) {
      notify('عنوان مقاله و چکیده را وارد کنید');
      return;
    }

    setSaving(true);
    try {
      const method = editingId ? 'PUT' : 'POST';
      const payload = {
        ...form,
        category_title:
          CATEGORY_TITLES[form.category_slug] || 'استایل و ست کردن',
        is_published: Boolean(form.is_published),
        ...(editingId ? { id: editingId } : {}),
      };

      const res = await fetch('/api/admin/magazine', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error || 'خطا در ذخیره مقاله');
      } else {
        notify(
          editingId
            ? 'مقاله ویرایش و ذخیره شد'
            : 'مقاله جدید در مجله ثبت شد'
        );
        startCreateNew();
        await fetchArticles();
      }
    } catch {
      notify('خطا در ارتباط با سرور');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#e8ece7] rounded-2xl p-5 space-y-5"
      >
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#e8ece7] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#eaf0eb] text-[#304b3d] grid place-items-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold m-0">
                {editingId
                  ? `ویرایش مقاله #${faNum(editingId)}`
                  : 'افزودن مقاله جدید به مجله سایرا'}
              </h2>
              <p className="text-[11px] text-[#929991] mt-0.5">
                اطلاعات مقاله، سئو، تصویر شاخص، بخش‌های متن و پیشنهاد محصول مرتبط را تکمیل کنید.
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={startCreateNew}
              className="h-9 px-3.5 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>ایجاد مقاله جدید</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold mb-1.5">عنوان مقاله *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثلاً راهنمای انتخاب سایز کت و کاپشن در خرید اینترنتی"
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">آدرس خوانا (Slug)</label>
            <input
              dir="ltr"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="how-to-choose-jacket-size"
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none focus:border-[#304b3d]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">دسته‌بندی مجله</label>
            <select
              value={form.category_slug}
              onChange={(e) => setForm({ ...form, category_slug: e.target.value })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 text-xs bg-white outline-none focus:border-[#304b3d]"
            >
              <option value="buying-guide">راهنمای خرید و سایز</option>
              <option value="style-guide">استایل و ست کردن</option>
              <option value="fashion-news">اخبار مد و فشن</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">دسته‌بندی محصول پیشنهادی</label>
            <select
              value={form.related_product_category}
              onChange={(e) => setForm({ ...form, related_product_category: e.target.value })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 text-xs bg-white outline-none focus:border-[#304b3d]"
            >
              <option value="همه محصولات">همه محصولات</option>
              <option value="زنانه">زنانه</option>
              <option value="مردانه">مردانه</option>
              <option value="بچه‌گانه">بچه‌گانه</option>
              <option value="کیف و کفش">کیف و کفش</option>
              <option value="ورزشی">ورزشی</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">وضعیت انتشار</label>
            <select
              value={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: Number(e.target.value) })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 text-xs bg-white outline-none focus:border-[#304b3d]"
            >
              <option value={1}>منتشرشده در مجله</option>
              <option value={0}>پیش‌نویس (عدم نمایش عمومی)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">نام نویسنده / تحریریه</label>
            <input
              value={form.author_name}
              onChange={(e) => setForm({ ...form, author_name: e.target.value })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">زمان مطالعه (دقیقه)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={form.read_time}
              onChange={(e) => setForm({ ...form, read_time: Number(e.target.value) || 5 })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1.5">تاریخ انتشار</label>
            <input
              type="date"
              dir="ltr"
              value={form.published_at}
              onChange={(e) => setForm({ ...form, published_at: e.target.value })}
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold mb-1.5">چکیده / خلاصه مقاله *</label>
          <textarea
            required
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            placeholder="خلاصه‌ای جذاب از موضوع مقاله برای نمایش در لیست مجله و ابتدای مطلب..."
            className="w-full min-h-[76px] border border-[#e8ece7] bg-[#fcfcfa] rounded-xl p-3 text-xs outline-none focus:border-[#304b3d]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-start border-t border-[#e8ece7] pt-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-bold mb-1.5">آدرس تصویر شاخص</label>
                <input
                  dir="ltr"
                  value={form.cover_image}
                  onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
                  placeholder="/uploads/pic/hero.webp"
                  className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
                />
              </div>
              <label className="mt-5 h-11 px-4 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'در حال آپلود...' : 'آپلود تصویر'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1.5">متن جایگزین تصویر (Alt) برای سئو</label>
              <input
                value={form.cover_alt}
                onChange={(e) => setForm({ ...form, cover_alt: e.target.value })}
                placeholder="توضیح دقیق تصویر شاخص مقاله"
                className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
              />
            </div>
          </div>

          <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#e8ece7] bg-[#f5f7f4] flex items-center justify-center">
            {form.cover_image ? (
              <img
                src={form.cover_image}
                alt={form.cover_alt || form.title || 'پیش‌نمایش تصویر شاخص'}
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-7 h-7 text-[#929991]" />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 border-t border-[#e8ece7] pt-4">
          <div>
            <label className="block text-[11px] font-bold mb-1.5">
              عنوان سئو (Meta Title) — {faNum(form.seo_title.length)} کاراکتر
            </label>
            <input
              maxLength={80}
              value={form.seo_title}
              onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
              placeholder="عنوان بهینه برای موتورهای جستجو"
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1.5">
              توضیحات متا (Meta Description) — {faNum(form.seo_description.length)} کاراکتر
            </label>
            <input
              maxLength={170}
              value={form.seo_description}
              onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
              placeholder="توضیح مختصر و جذاب برای نتایج جستجو"
              className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3.5 text-xs outline-none"
            />
          </div>
        </div>

        <div className="border-t border-[#e8ece7] pt-4 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-extrabold m-0 inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#304b3d]" />
              <span>بخش‌های متن مقاله و نکات طلایی</span>
            </h3>
            <button
              type="button"
              onClick={addSectionRow}
              className="h-8 px-3 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن بخش جدید</span>
            </button>
          </div>

          {form.sections.map((sec, idx) => (
            <div key={idx} className="border border-[#e8ece7] rounded-xl p-3.5 bg-[#fcfcfa] space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#304b3d]">بخش #{faNum(idx + 1)}</span>
                {form.sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSectionRow(idx)}
                    className="text-[11px] text-[#b85f54] font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف بخش</span>
                  </button>
                )}
              </div>

              <input
                value={sec.heading}
                onChange={(e) => updateSection(idx, 'heading', e.target.value)}
                placeholder="سرتیتر بخش (H2)"
                className="w-full h-10 border border-[#e8ece7] bg-white rounded-xl px-3 text-xs outline-none"
              />

              <textarea
                value={sec.body}
                onChange={(e) => updateSection(idx, 'body', e.target.value)}
                placeholder="متن کامل این بخش..."
                className="w-full min-h-[85px] border border-[#e8ece7] bg-white rounded-xl p-3 text-xs outline-none"
              />

              <div className="relative">
                <Sparkles className="w-3.5 h-3.5 text-[#304b3d] absolute right-3 top-3" />
                <input
                  value={sec.tip}
                  onChange={(e) => updateSection(idx, 'tip', e.target.value)}
                  placeholder="نکته طلایی این بخش (اختیاری)"
                  className="w-full h-10 border border-[#e8ece7] bg-white rounded-xl pr-8 pl-3 text-xs outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-11 px-6 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? 'در حال ذخیره...'
                : editingId
                ? 'ذخیره ویرایش مقاله'
                : 'انتشار / ثبت مقاله'}
            </span>
          </button>
          <button
            type="button"
            onClick={startCreateNew}
            className="h-11 px-4 rounded-xl border border-[#e8ece7] text-xs font-semibold"
          >
            پاک کردن فرم
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#e8ece7] rounded-2xl p-5">
        <h2 className="text-sm font-bold mb-4">مقالات ثبت‌شده در مجله سایرا</h2>
        {loading ? (
          <div className="text-center py-8 text-xs text-[#929991]">در حال بارگذاری مقالات...</div>
        ) : articles.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#929991]">مقاله‌ای ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[680px] text-right">
              <thead>
                <tr className="border-b border-[#e8ece7] bg-[#fafbf9] text-[11px] text-[#929991]">
                  <th className="py-3 px-2.5 font-medium">عنوان مقاله</th>
                  <th className="py-3 px-2.5 font-medium">دسته مجله</th>
                  <th className="py-3 px-2.5 font-medium">محصول پیشنهادی</th>
                  <th className="py-3 px-2.5 font-medium">وضعیت</th>
                  <th className="py-3 px-2.5 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((art) => (
                  <tr key={art.id} className="border-b border-[#e8ece7] text-xs">
                    <td className="py-3 px-2.5">
                      <div className="font-bold">{art.title}</div>
                      <a
                        href={`/magazine/${art.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-[#304b3d] hover:underline mt-0.5"
                        dir="ltr"
                      >
                        <span>/magazine/{art.slug}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-2.5">{art.category_title}</td>
                    <td className="py-3 px-2.5">{art.related_product_category}</td>
                    <td className="py-3 px-2.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          art.is_published === 0
                            ? 'bg-[#fff1e5] text-[#a77942]'
                            : 'bg-[#eaf0eb] text-[#304b3d]'
                        }`}
                      >
                        {art.is_published === 0 ? 'پیش‌نویس' : 'منتشرشده'}
                      </span>
                    </td>
                    <td className="py-3 px-2.5">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(art)}
                          className="px-3 py-1.5 rounded-lg bg-[#eaf0eb] text-[#304b3d] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>ویرایش</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(art.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#fff0ee] text-[#b85f54] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}