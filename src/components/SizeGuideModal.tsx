'use client';

import React, { useState } from 'react';
import { Ruler, X } from 'lucide-react';
import BaleIcon from '@/components/BaleIcon';

export const BALE_SUPPORT_URL = 'https://ble.ir/sairasupport';

export type GuideTab = 'tshirt' | 'shirt' | 'hoodie' | 'jacket' | 'pants' | 'shoes';interface SizeRow {
  size: string;
  col1: string;
  col2: string;
  col3: string;
}

const SIZE_TABLES: Record<
  GuideTab,
  {
    title: string;
    headers: [string, string, string, string];
    rows: SizeRow[];
    tip: string;
  }
> = {
  tshirt: {
    title: 'راهنمای سایز تیشرت',
    headers: ['سایز', 'دور سینه (cm)', 'قد لباس (cm)', 'عرض شانه (cm)'],
    rows: [
      { size: 'S', col1: '۹۴ - ۹۸', col2: '۶۷', col3: '۴۳' },
      { size: 'M', col1: '۱۰۰ - ۱۰۴', col2: '۷۰', col3: '۴۵' },
      { size: 'L', col1: '۱۰۶ - ۱۱۲', col2: '۷۲', col3: '۴۷' },
      { size: 'XL', col1: '۱۱۴ - ۱۲۰', col2: '۷۵', col3: '۵۰' },
    ],
    tip: 'برای استایل آزادتر یا تی‌شرت‌های لش، یک سایز بزرگ‌تر انتخاب کنید.',
  },
  shirt: {
    title: 'راهنمای سایز پیراهن',
    headers: ['سایز', 'دور سینه (cm)', 'قد پیراهن (cm)', 'قد آستین (cm)'],
    rows: [
      { size: 'S', col1: '۹۶ - ۱۰۰', col2: '۷۱', col3: '۶۱' },
      { size: 'M', col1: '۱۰۲ - ۱۰۶', col2: '۷۳', col3: '۶۲' },
      { size: 'L', col1: '۱۰۸ - ۱۱۴', col2: '۷۶', col3: '۶۴' },
      { size: 'XL', col1: '۱۱۶ - ۱۲۲', col2: '۷۸', col3: '۶۵' },
    ],
    tip: 'برای پیراهن‌های کتان و لینن، اگر بین دو سایز هستید سایز بزرگ‌تر را برگزینید.',
  },
  hoodie: {
    title: 'راهنمای سایز هودی و دورس',
    headers: ['سایز', 'دور سینه (cm)', 'قد هودی (cm)', 'قد آستین (cm)'],
    rows: [
      { size: 'S', col1: '۱۰۲ - ۱۰۶', col2: '۶۶', col3: '۶۰' },
      { size: 'M', col1: '۱۰۸ - ۱۱۴', col2: '۶۹', col3: '۶۲' },
      { size: 'L', col1: '۱۱۶ - ۱۲۲', col2: '۷۱', col3: '۶۳' },
      { size: 'XL', col1: '۱۲۴ - ۱۳۰', col2: '۷۴', col3: '۶۵' },
    ],
    tip: 'هودی‌ها معمولاً اندکی آزادتر دوخته می‌شوند؛ جدول را با یک هودی موجود خود مقایسه کنید.',
  },
  jacket: {
    title: 'راهنمای سایز کاپشن و کت',
    headers: ['سایز', 'دور سینه (cm)', 'قد کاپشن (cm)', 'عرض شانه (cm)'],
    rows: [
      { size: 'S', col1: '۱۰۴ - ۱۰۸', col2: '۶۸', col3: '۴۵' },
      { size: 'M', col1: '۱۱۰ - ۱۱۶', col2: '۷۱', col3: '۴۷' },
      { size: 'L', col1: '۱۱۸ - ۱۲۴', col2: '۷۳', col3: '۴۹' },
      { size: 'XL', col1: '۱۲۶ - ۱۳۲', col2: '۷۶', col3: '۵۲' },
    ],
    tip: 'در صورت پوشیدن پلیور یا هودی زیر کاپشن، ۳ تا ۵ سانتی‌متر فضای اضافه در نظر بگیرید.',
  },
  pants: {
    title: 'راهنمای سایز شلوار',
    headers: ['سایز', 'دور کمر (cm)', 'دور باسن (cm)', 'قد شلوار (cm)'],
    rows: [
      { size: 'S / ۳۸', col1: '۷۲ - ۷۶', col2: '۹۴ - ۹۸', col3: '۹۸' },
      { size: 'M / ۴۰', col1: '۷۸ - ۸۲', col2: '۱۰۰ - ۱۰۴', col3: '۱۰۰' },
      { size: 'L / ۴۲', col1: '۸۴ - ۸۸', col2: '۱۰۶ - ۱۱۰', col3: '۱۰۲' },
      { size: 'XL / ۴۴', col1: '۹۰ - ۹۶', col2: '۱۱۲ - ۱۱۸', col3: '۱۰۴' },
    ],
    tip: 'دور کمر را در باریک‌ترین بخش و بدون کشیدن بیش از حد متر اندازه بگیرید.',
  },
  shoes: {
    title: 'راهنمای سایز کفش (سانتی‌متر تا EU)',
    headers: ['سایز EU', 'طول پا (cm)', 'پیشنهاد پا', 'توضیح'],
    rows: [
      { size: '38', col1: '۲۴.۰ cm', col2: 'نرمال تا باریک', col3: 'مناسب اغلب قالب‌ها' },
      { size: '39', col1: '۲۴.۵ cm', col2: 'نرمال', col3: 'سایز استاندارد' },
      { size: '40', col1: '۲۵.۲ cm', col2: 'نرمال', col3: 'سایز استاندارد' },
      { size: '41', col1: '۲۶.۰ cm', col2: 'نرمال تا کمی پهن', col3: 'در پای پهن +۰.۵cm' },
      { size: '42', col1: '۲۶.۷ cm', col2: 'نرمال تا پهن', col3: 'مناسب کفش روزمره' },
    ],
    tip: 'عصرها که پا کمی متورم‌تر است، طول کف پا را از پاشنه تا بلندترین انگشت اندازه بگیرید.',
  },
};

export function SizeGuideContent({
  initialTab = 'tshirt',
}: {
  initialTab?: GuideTab;
}) {
  const [tab, setTab] = useState<GuideTab>(initialTab);
  const current = SIZE_TABLES[tab];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'tshirt' as const, label: 'تیشرت' },
          { id: 'shirt' as const, label: 'پیراهن' },
          { id: 'hoodie' as const, label: 'هودی' },
          { id: 'jacket' as const, label: 'کاپشن' },
          { id: 'pants' as const, label: 'شلوار' },
          { id: 'shoes' as const, label: 'کفش' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-9 px-3.5 rounded-xl text-xs font-bold border transition ${
              tab === item.id
                ? 'bg-[#304b3d] border-[#304b3d] text-white'
                : 'bg-[#f7f8f5] border-[#e9eae5] text-[#5b6158] hover:border-[#304b3d]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border border-[#e9eae5] rounded-2xl">
        <table className="w-full border-collapse min-w-[440px] text-right text-xs">
          <thead>
            <tr className="bg-[#f7f8f5] border-b border-[#e9eae5] text-[#5b6158]">
              {current.headers.map((h) => (
                <th key={h} className="py-2.5 px-3 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {current.rows.map((r) => (
              <tr key={r.size} className="border-b last:border-b-0 border-[#e9eae5]">
                <td className="py-2.5 px-3 font-extrabold text-[#304b3d]">{r.size}</td>
                <td className="py-2.5 px-3">{r.col1}</td>
                <td className="py-2.5 px-3">{r.col2}</td>
                <td className="py-2.5 px-3 text-[#676c64]">{r.col3}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-[#eaf0eb] text-[#22382d] rounded-xl p-3.5 text-xs leading-relaxed">
        <strong>نکته انتخاب سایز: </strong>
        {current.tip}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-[#898d85]">
          در انتخاب سایز تردید دارید؟ مستقیم در پیام‌رسان بله از مشاوران سایرا بپرسید:
        </span>
        <a
          href={BALE_SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="h-10 px-4 rounded-xl bg-[#27a770] hover:bg-[#1f8d5e] text-white text-xs font-bold inline-flex items-center gap-2 transition"
        >
          <BaleIcon className="w-4 h-4" />
          <span>پشتیبانی در چت بله</span>
        </a>
      </div>
    </div>
  );
}

export default function SizeGuideModal({
  open,
  onClose,
  defaultTab = 'tshirt',
}: {
  open: boolean;
  onClose: () => void;
  defaultTab?: GuideTab;
}) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-[#141c16]/55 backdrop-blur-sm z-[95] flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-[20px] w-full max-w-[640px] max-h-[90dvh] overflow-y-auto p-5 sm:p-6 relative shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن راهنمای سایز"
          className="absolute top-4 left-4 w-9 h-9 rounded-full border border-[#e9eae5] bg-white grid place-items-center"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
          <Ruler className="w-3.5 h-3.5 text-[#304b3d]" />
          <span>SIZE GUIDE · SAIRA SHOP</span>
        </div>
        <h2 className="text-lg font-extrabold mb-4">راهنمای جامع سایزبندی</h2>

        <SizeGuideContent initialTab={defaultTab} />
      </div>
    </div>
  );
}