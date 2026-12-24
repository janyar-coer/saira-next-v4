// src/modules/auth/auth.session.ts
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getEnv, getPanelSecret } from '@/core/config/env';
import { AppError } from '@/core/http/app-error';
import type {
  UserRole,
  SessionPayload,
  StoreSessionPayload,
  PanelSessionPayload,
} from './auth.types';

const STORE_COOKIE = 'saira_store_session';
const PANEL_COOKIE = 'saira_panel_session';

const STORE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PANEL_TTL_MS = 24 * 60 * 60 * 1000;

function sign(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}
function encodeAndSign(payload: object, secret: string): string {
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${b64}.${sign(b64, secret)}`;
}
function decodeAndVerify(token: string, secret: string, expectedScope: 'store' | 'panel'): any {
  if (!token || !token.includes('.')) throw AppError.unauthorized('سشن نامعتبر است');
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) throw AppError.unauthorized('سشن نامعتبر است');
  const expected = sign(b64, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw AppError.unauthorized('امضای سشن نامعتبر است');
  }
  let payload: any;
  try {
    payload = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
  } catch {
    throw AppError.unauthorized('سشن نامعتبر است');
  }
  if (payload.scope !== expectedScope) throw AppError.unauthorized('سشن نامعتبر است');
  if (!payload.exp || Date.now() > payload.exp) throw AppError.unauthorized('نشست منقضی شده است');
  return payload;
}

// ---------- Store session ----------
export function createStoreSessionToken(userId: number, ttlMs: number = STORE_TTL_MS): string {
  const env = getEnv();
  const payload: StoreSessionPayload = { userId, exp: Date.now() + ttlMs, scope: 'store' };
  return encodeAndSign(payload, env.AUTH_SECRET);
}
export function verifyStoreSessionToken(token: string): StoreSessionPayload {
  const env = getEnv();
  return decodeAndVerify(token, env.AUTH_SECRET, 'store') as StoreSessionPayload;
}

// ---------- Panel session ----------
export function createPanelSessionToken(
  userId: number,
  role: UserRole,
  tokenVersion: number,
  ttlMs: number = PANEL_TTL_MS
): string {
  const secret = getPanelSecret();
  const payload: PanelSessionPayload = {
    userId,
    role,
    tokenVersion,
    exp: Date.now() + ttlMs,
    scope: 'panel',
  };
  return encodeAndSign(payload, secret);
}
export function verifyPanelSessionToken(token: string): PanelSessionPayload {
  const secret = getPanelSecret();
  return decodeAndVerify(token, secret, 'panel') as PanelSessionPayload;
}

// ---------- Cookies ----------
function isProd() {
  return process.env.NODE_ENV === 'production';
}

export function setStoreSessionCookie(token: string): void {
  cookies().set(STORE_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(STORE_TTL_MS / 1000),
  });
}
export function clearStoreSessionCookie(): void {
  cookies().set(STORE_COOKIE, '', {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
export function setPanelSessionCookie(token: string): void {
  cookies().set(PANEL_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(PANEL_TTL_MS / 1000),
  });
}
export function clearPanelSessionCookie(): void {
  cookies().set(PANEL_COOKIE, '', {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}
export function getStoreSessionToken(): string | null {
  return cookies().get(STORE_COOKIE)?.value ?? null;
}
export function getPanelSessionToken(): string | null {
  return cookies().get(PANEL_COOKIE)?.value ?? null;
}

// ---------- Legacy aliases (فقط برای سازگاری موقت؛ در مرحله بعد حذف می‌شوند) ----------
export function createSessionToken(userId: number, _role?: UserRole, ttlMs?: number): string {
  return createStoreSessionToken(userId, ttlMs);
}
export function verifySessionToken(token: string): SessionPayload {
  const p = verifyStoreSessionToken(token);
  return { userId: p.userId, role: 'customer' as UserRole, exp: p.exp };
}
export const getSessionToken = getStoreSessionToken;
export const setSessionCookie = setStoreSessionCookie;
export const clearSessionCookie = clearStoreSessionCookie;