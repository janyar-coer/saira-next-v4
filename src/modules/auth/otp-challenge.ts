// src/modules/auth/otp-challenge.ts
import crypto from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';

const OTP_TTL_SECONDS = 180;
const MAX_ATTEMPTS = 5;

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
  return s;
}

export function isValidIranMobile(phone: string): boolean {
  return /^09\d{9}$/.test(phone);
}

function hashCode(code: string): string {
  const env = getEnv();
  return crypto.createHmac('sha256', env.AUTH_SECRET).update(code).digest('hex');
}

function generateChallengeToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export async function storeOtp(input: {
  phone: string;
  code: string;
  ip?: string | null;
  userAgent?: string | null;
}): Promise<string> {
  const challengeToken = generateChallengeToken();
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);
  await getPool().execute(
    `INSERT INTO otp_requests
      (phone, code_hash, challenge_token, attempts, max_attempts, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, 0, ?, ?, ?, ?)`,
    [
      input.phone,
      hashCode(input.code),
      challengeToken,
      MAX_ATTEMPTS,
      input.ip ?? null,
      input.userAgent ?? null,
      expiresAt,
    ]
  );
  return challengeToken;
}

export async function verifyOtp(input: {
  phone: string;
  code: string;
  challenge: string;
}): Promise<{ phone: string }> {
  const phone = normalizePhone(input.phone);
  const code = String(input.code ?? '').trim();
  if (!isValidIranMobile(phone)) throw AppError.badRequest('شماره موبایل معتبر نیست');
  if (!/^\d{5}$/.test(code)) throw AppError.badRequest('کد تایید باید ۵ رقمی باشد');

  const pool = getPool();
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, phone, code_hash, attempts, max_attempts, expires_at, used_at
     FROM otp_requests WHERE challenge_token = ? LIMIT 1`,
    [input.challenge]
  );
  const rec = rows[0];
  if (!rec) throw AppError.badRequest('چالش OTP نامعتبر است');
  if (rec.used_at) throw AppError.badRequest('این کد قبلاً استفاده شده است');
  if (rec.phone !== phone) throw AppError.badRequest('شماره با چالش مطابقت ندارد');
  if (new Date(rec.expires_at).getTime() < Date.now()) {
    throw AppError.badRequest('کد تایید منقضی شده است');
  }
  if (Number(rec.attempts) >= Number(rec.max_attempts)) {
    throw AppError.badRequest('تعداد تلاش‌های ناموفق بیش از حد مجاز است؛ کد جدید بگیرید');
  }

  if (hashCode(code) !== rec.code_hash) {
    await pool.execute(`UPDATE otp_requests SET attempts = attempts + 1 WHERE id = ?`, [rec.id]);
    throw AppError.badRequest('کد تایید نادرست است');
  }

  await pool.execute(`UPDATE otp_requests SET used_at = CURRENT_TIMESTAMP WHERE id = ?`, [rec.id]);
  return { phone };
}