// src/modules/auth/otp-challenge.ts
import crypto from 'node:crypto';
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';

const OTP_TTL_MS = 3 * 60 * 1000; // ۳ دقیقه

export interface OtpChallengePayload {
  phone: string;
  code: string;
  exp: number;
}

const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
const arabicDigits = '٠١٢٣٤٥٦٧٨٩';

export function normalizePhone(input: string): string {
  if (!input) return '';

  let s = input.trim();
  s = s.replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)));
  s = s.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  s = s.replace(/[\s\-()]/g, '');

  if (s.startsWith('+98')) s = '0' + s.slice(3);
  else if (s.startsWith('0098')) s = '0' + s.slice(4);
  else if (s.startsWith('98') && s.length === 12) s = '0' + s.slice(2);
  else if (s.startsWith('9') && s.length === 10) s = '0' + s;
  else if (s.startsWith('09') === false && s.startsWith('0') === false && s.length === 11) {
    // در صورت نیاز
  }

  return s;
}

export function isValidIranMobile(phone: string): boolean {
  return /^09\d{9}$/.test(phone);
}

function sign(payloadB64: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
}

export function createOtpChallenge(
  phone: string,
  code: string,
  ttlMs: number = OTP_TTL_MS
): string {
  const env = getEnv();
  const payload: OtpChallengePayload = {
    phone,
    code,
    exp: Date.now() + ttlMs,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(payloadB64, env.AUTH_SECRET);
  return `${payloadB64}.${sig}`;
}

export function verifyOtpChallenge(token: string): OtpChallengePayload {
  if (!token || !token.includes('.')) {
    throw AppError.badRequest('چالش OTP نامعتبر است');
  }
  const env = getEnv();
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) {
    throw AppError.badRequest('چالش OTP نامعتبر است');
  }

  const expected = sign(payloadB64, env.AUTH_SECRET);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw AppError.badRequest('امضای چالش OTP نامعتبر است');
  }

  let payload: OtpChallengePayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    throw AppError.badRequest('چالش OTP نامعتبر است');
  }

  if (!payload.phone || !payload.code || !payload.exp) {
    throw AppError.badRequest('چالش OTP ناقص است');
  }
  if (Date.now() > payload.exp) {
    throw AppError.badRequest('کد تایید منقضی شده است');
  }

  return payload;
}