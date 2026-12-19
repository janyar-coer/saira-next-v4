import crypto from 'crypto';
import { cookies } from 'next/headers';

const SECRET = process.env.AUTH_SECRET || 'saira-shop-default-secret-key-change-me';

export type UserRole = 'admin' | 'vendor' | 'customer';

export interface SessionPayload {
  phone: string;
  role: UserRole;
  exp: number;
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('98') && digits.length === 12) return '0' + digits.slice(2);
  if (digits.startsWith('9') && digits.length === 10) return '0' + digits;
  return digits;
}

export function getRoleByPhone(phone: string): UserRole {
  const norm = normalizePhone(phone);
  const admins = (process.env.PANEL_ADMIN_PHONES || '')
    .split(',')
    .map((p) => normalizePhone(p.trim()))
    .filter(Boolean);
  const vendors = (process.env.PANEL_VENDOR_PHONES || '')
    .split(',')
    .map((p) => normalizePhone(p.trim()))
    .filter(Boolean);

  if (admins.includes(norm)) return 'admin';
  if (vendors.includes(norm)) return 'vendor';
  return 'customer';
}

export function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken<T = any>(token: string): T | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
    if (sig !== expected) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function getSession(): SessionPayload | null {
  const cookieStore = cookies();
  const token = cookieStore.get('saira_session')?.value;
  if (!token) return null;
  return verifyToken<SessionPayload>(token);
}