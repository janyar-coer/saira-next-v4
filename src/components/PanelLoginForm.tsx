'use client';

import React, { useState } from 'react';
import { Phone, Lock } from 'lucide-react';

export default function PanelLoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendOtp() {
    if (!/^09\d{9}$/.test(phone.trim())) {
      setError('شماره موبایل ۱۱ رقمی معتبر وارد کنید');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      const ch = data?.challenge || data?.data?.challenge;
      if (!res.ok || data?.ok === false || !ch) {
        setError(data?.error || 'خطا در ارسال پیامک');
      } else {
        setChallenge(ch);
        setOtpSent(true);
      }
    } catch {
      setError('خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const body =
        mode === 'password'
          ? { mode: 'password', phone: phone.trim(), password }
          : { mode: 'otp', phone: phone.trim(), code: code.trim(), challenge };
      const res = await fetch('/api/panel/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || data?.ok === false) {
        setError(data?.error || 'خطا در ورود');
      } else {
        onSuccess();
      }
    } catch {
      setError('خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-[#f5f7f4] p-4" dir="rtl">
      <div className="w-full max-w-[440px] bg-white border border-[#e8ece7] rounded-[20px] p-7 shadow-lg">
        <div className="flex items-center justify-center gap-2.5 mb-2">
          <img
            src="/uploads/pic/logo.webp"
            alt="سایرا شاپ"
            className="w-9 h-9 rounded-xl object-contain border border-[#e8ece7]"
          />
          <span className="text-xl font-extrabold text-[#242b26]">سایرا شاپ</span>
        </div>
        <p className="text-center text-[11px] text-[#929991] mb-6">
          ورود به پنل مدیریت نسخه ۴
        </p>

        <div className="grid grid-cols-2 gap-2 bg-[#f5f7f4] p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => { setMode('password'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'password' ? 'bg-[#304b3d] text-white' : 'text-[#6e766e]'
            }`}
          >
            رمز عبور
          </button>
          <button
            type="button"
            onClick={() => { setMode('otp'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'otp' ? 'bg-[#304b3d] text-white' : 'text-[#6e766e]'
            }`}
          >
            کد پیامکی
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1.5">شماره موبایل</label>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Phone className="w-4 h-4 text-[#929991] absolute right-3 top-3.5" />
                <input
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={11}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="09xxxxxxxxx"
                  className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl pr-9 pl-3 text-xs outline-none focus:border-[#304b3d]"
                />
              </div>
              {mode === 'otp' && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="px-3.5 h-11 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold whitespace-nowrap disabled:opacity-50"
                >
                  {otpSent ? 'ارسال مجدد' : 'ارسال کد'}
                </button>
              )}
            </div>
          </div>

          {mode === 'password' && (
            <div>
              <label className="block text-xs font-bold mb-1.5">رمز عبور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#929991] absolute right-3 top-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور خود را وارد کنید"
                  className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl pr-9 pl-3 text-xs outline-none focus:border-[#304b3d]"
                />
              </div>
            </div>
          )}

          {mode === 'otp' && otpSent && (
            <div>
              <label className="block text-xs font-bold mb-1.5">کد ۵ رقمی پیامکی</label>
              <input
                dir="ltr"
                inputMode="numeric"
                maxLength={5}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="12345"
                className="w-full h-11 border border-[#e8ece7] bg-[#fcfcfa] rounded-xl px-3 text-center text-base font-bold tracking-widest outline-none focus:border-[#304b3d]"
              />
            </div>
          )}

          {error && <p className="text-xs text-[#b85f54] leading-relaxed">{error}</p>}

          <button
            type="submit"
            disabled={loading || (mode === 'otp' && !otpSent)}
            className="w-full h-11 rounded-xl bg-[#304b3d] hover:bg-[#22382d] text-white text-xs font-bold disabled:opacity-50"
          >
            {loading ? 'در حال ورود...' : 'ورود به پنل'}
          </button>
        </form>
      </div>
    </div>
  );
}