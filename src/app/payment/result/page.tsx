'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function ResultContent() {
  const params = useSearchParams();
  const status = params.get('status');
  const orderCode =
    params.get('orderCode') || params.get('order') || '---';
  const isSuccess = status === 'success';

  useEffect(() => {
    if (!isSuccess) return;
    try {
      const saved = localStorage.getItem('sairashop_v3_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        parsed.cart = [];
        parsed.coupon = null;
        localStorage.setItem('sairashop_v3_state', JSON.stringify(parsed));
      }
    } catch {}
  }, [isSuccess]);

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
      <div
        className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 ${
          isSuccess ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
        }`}
      >
        {isSuccess ? (
          <svg className="w-10 h-10" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-10 h-10" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>

      <h1 className="text-2xl font-bold text-slate-900 mb-2">
        {isSuccess ? 'پرداخت با موفقیت انجام شد' : 'پرداخت ناموفق بود'}
      </h1>
      <p className="text-sm text-slate-500 mb-6 leading-relaxed">
        {isSuccess
          ? 'سفارش شما با موفقیت در سیستم ثبت شد و پیامک تایید برای شماره همراه شما ارسال گردید.'
          : 'تراکنش تکمیل نشد. در صورت کسر وجه از حساب، مبلغ حداکثر تا ۷۲ ساعت به حساب شما بازمی‌گردد.'}
      </p>

      <div className="bg-slate-50 rounded-2xl p-4 mb-6 space-y-3 text-sm border border-slate-100">
        <div className="flex justify-between items-center">
          <span className="text-slate-500">شماره سفارش:</span>
          <span className="font-bold text-slate-800" dir="ltr">
            {orderCode}
          </span>
        </div>
      </div>

      <Link
        href="/"
        className="block w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition"
      >
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <Suspense fallback={<div className="text-slate-500 text-sm">در حال بررسی وضعیت تراکنش...</div>}>
        <ResultContent />
      </Suspense>
    </main>
  );
}