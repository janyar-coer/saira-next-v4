import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getPool } from '@/lib/db';

export type PanelRole = 'owner' | 'seller' | 'operator';

export interface PanelSessionUser {
  id: number;
  username: string;
  display_name: string;
  phone: string;
  role: PanelRole;
  is_active: number;
}

export const PANEL_COOKIE_NAME = 'saira_panel_token';

const SECRET =
  process.env.PANEL_AUTH_SECRET ||
  process.env.SESSION_SECRET ||
  'saira-shop-default-secret-change-in-env-2026';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signPanelToken(payload: { userId: number; role: PanelRole; exp: number }): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyPanelToken(
  token: string
): { userId: number; role: PanelRole; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed?.userId || !parsed?.exp || Date.now() > Number(parsed.exp)) {
      return null;
    }
    return {
      userId: Number(parsed.userId),
      role: parsed.role as PanelRole,
      exp: Number(parsed.exp),
    };
  } catch {
    return null;
  }
}

export async function ensurePanelTablesAndOwner() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`panel_users\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`username\` VARCHAR(64) NOT NULL UNIQUE,
      \`display_name\` VARCHAR(120) NOT NULL DEFAULT '',
      \`phone\` VARCHAR(20) NOT NULL DEFAULT '',
      \`password_hash\` VARCHAR(255) NOT NULL,
      \`role\` ENUM('owner', 'seller', 'operator') NOT NULL DEFAULT 'seller',
      \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      KEY \`idx_panel_users_phone\` (\`phone\`),
      KEY \`idx_panel_users_role\` (\`role\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`audit_logs\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`user_id\` INT UNSIGNED NULL,
      \`username\` VARCHAR(64) NOT NULL DEFAULT '',
      \`action\` VARCHAR(80) NOT NULL,
      \`details\` TEXT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      KEY \`idx_audit_user\` (\`user_id\`),
      KEY \`idx_audit_action\` (\`action\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [rows]: any = await pool.query(
    "SELECT `id` FROM `panel_users` WHERE `role` = 'owner' OR LOWER(`username`) = 'alisa' LIMIT 1"
  );

  if (!rows || rows.length === 0) {
    const initialHash = hashPassword('Alisa26');
    await pool.query(
      `INSERT INTO \`panel_users\` (\`username\`, \`display_name\`, \`phone\`, \`password_hash\`, \`role\`, \`is_active\`)
       VALUES (?, ?, ?, ?, 'owner', 1)`,
      ['Alisa', 'مدیر اصلی سایرا شاپ', '', initialHash]
    );
  }
}

export async function logAudit(
  userId: number | null,
  username: string,
  action: string,
  details = ''
) {
  try {
    const pool = getPool();
    await pool.query(
      'INSERT INTO `audit_logs` (`user_id`, `username`, `action`, `details`) VALUES (?, ?, ?, ?)',
      [userId, username, action, details]
    );
  } catch {}
}

export async function getCurrentPanelUser(req?: Request): Promise<PanelSessionUser | null> {
  await ensurePanelTablesAndOwner();

  let token = '';
  if (req) {
    const authHeader = req.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      const cookieHeader = req.headers.get('cookie') || '';
      const match = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${PANEL_COOKIE_NAME}=`));
      if (match) {
        token = decodeURIComponent(match.slice(PANEL_COOKIE_NAME.length + 1));
      }
    }
  } else {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(PANEL_COOKIE_NAME)?.value || '';
    } catch {}
  }

  const payload = verifyPanelToken(token);
  if (!payload) return null;

  const pool = getPool();
  const [rows]: any = await pool.query(
    'SELECT `id`, `username`, `display_name`, `phone`, `role`, `is_active` FROM `panel_users` WHERE `id` = ? AND `is_active` = 1 LIMIT 1',
    [payload.userId]
  );

  if (!rows || !rows[0]) return null;
  return rows[0] as PanelSessionUser;
}

export function canManageProducts(role: PanelRole): boolean {
  return role === 'owner' || role === 'seller';
}

export function canManageOrders(role: PanelRole): boolean {
  return role === 'owner' || role === 'seller' || role === 'operator';
}

export function canUpdateOrderStatus(role: PanelRole): boolean {
  return role === 'owner' || role === 'operator';
}

export function isOwner(role: PanelRole): boolean {
  return role === 'owner';
}