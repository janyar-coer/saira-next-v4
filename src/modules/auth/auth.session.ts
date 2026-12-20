// src/modules/auth/auth.session.ts
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getEnv } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';
import type { SessionPayload, UserRole } from './auth.types';

const COOKIE_NAME = 'saira_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // ۷ روز

function sign(payloadB64: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(
  userId: number,
  role: UserRole,
  ttlMs: number = SESSION_TTL_MS
): string {
  const env = getEnv();
  const payload: SessionPayload = {
    userId,
    role,
    exp: Date.now() + ttlMs,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(payloadB64, env.AUTH_SECRET);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload {
  if (!token || !token.includes('.')) {
    throw AppError.unauthorized('سشن نامعتبر است');
  }
  const env = getEnv();
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) {
    throw AppError.unauthorized('سشن نامعتبر است');
  }

  const expected = sign(payloadB64, env.AUTH_SECRET);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw AppError.unauthorized('امضای سشن نامعتبر است');
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    throw AppError.unauthorized('سشن نامعتبر است');
  }

  if (!payload.userId || !payload.role || !payload.exp) {
    throw AppError.unauthorized('سشن ناقص است');
  }
  if (Date.now() > payload.exp) {
    throw AppError.unauthorized('نشست منقضی شده است');
  }

  return payload;
}

export function setSessionCookie(token: string): void {
  const secure = process.env.NODE_ENV === 'production';
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(): void {
  cookies().set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function getSessionToken(): string | null {
  return cookies().get(COOKIE_NAME)?.value ?? null;
}