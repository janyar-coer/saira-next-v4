// src/core/security/rate-limit.ts
import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '@/core/db/connection';

export interface LoginRateRule {
  maxAttempts: number;
  windowMinutes: number;
  lockMinutes: number;
}

const DEFAULT_LOGIN_RULE: LoginRateRule = {
  maxAttempts: 10,
  windowMinutes: 15,
  lockMinutes: 15,
};

export async function recordLoginAttempt(
  identifier: string,
  success: boolean,
  ip?: string | null,
  userAgent?: string | null
): Promise<void> {
  try {
    await getPool().execute(
      `INSERT INTO login_attempts (identifier, ip_address, success, user_agent)
       VALUES (?, ?, ?, ?)`,
      [identifier, ip ?? null, success ? 1 : 0, userAgent ?? null]
    );
  } catch {
    // never crash the request on login-attempt tracking failure
  }
}

export async function isLoginBlocked(
  identifier: string,
  rule: LoginRateRule = DEFAULT_LOGIN_RULE
): Promise<{ blocked: boolean; retryAfterMinutes?: number }> {
  try {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS failures
       FROM login_attempts
       WHERE identifier = ? AND success = 0
         AND created_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [identifier, rule.windowMinutes]
    );
    const failures = Number(rows[0]?.failures ?? 0);
    if (failures < rule.maxAttempts) return { blocked: false };

    const [rows2] = await getPool().execute<RowDataPacket[]>(
      `SELECT TIMESTAMPDIFF(MINUTE, MAX(created_at), NOW()) AS minutes_since
       FROM login_attempts
       WHERE identifier = ? AND success = 0`,
      [identifier]
    );
    const minutesSince = Number(rows2[0]?.minutes_since ?? 0);
    if (minutesSince < rule.lockMinutes) {
      return { blocked: true, retryAfterMinutes: rule.lockMinutes - minutesSince };
    }
    return { blocked: false };
  } catch {
    // fail-open: if DB check fails, allow (avoid locking out everyone on DB hiccup)
    return { blocked: false };
  }
}

export async function clearLoginAttempts(identifier: string): Promise<void> {
  try {
    await getPool().execute(
      `UPDATE login_attempts SET success = 1
       WHERE identifier = ? AND success = 0`,
      [identifier]
    );
  } catch {
    // ignore
  }
}

// ---------- In-memory rate limiter (bounded, no leak) ----------

const MAX_BUCKETS = 5000; // سقف تعداد کلیدها در حافظه

interface Bucket {
  count: number;
  resetAt: number;
}
const buckets = new Map<string, Bucket>();

/**
 * پاک‌سازی فرصت‌طلبانه: فقط وقتی Map به سقف نزدیک شد.
 * - ابتدا ورودی‌های منقضی را حذف می‌کند
 * - اگر باز هم بزرگ بود، قدیمی‌ترین ورودی‌ها (FIFO) را حذف می‌کند
 * این کار حافظه را همیشه محدود نگه می‌دارد (حداکثر ~MAX_BUCKETS ورودی).
 */
function evictIfNeeded(now: number): void {
  if (buckets.size < MAX_BUCKETS) return;

  // ۱) حذف ورودی‌های منقضی‌شده
  const entries = Array.from(buckets.entries());
  for (let i = 0; i < entries.length; i++) {
    const key = entries[i][0];
    const bucket = entries[i][1];
    if (bucket.resetAt <= now) buckets.delete(key);
  }

  // ۲) اگر باز هم از سقف بزرگ‌تر بود، قدیمی‌ترین‌ها را حذف کن
  if (buckets.size >= MAX_BUCKETS) {
    const overflow = buckets.size - MAX_BUCKETS + 100;
    const keys = Array.from(buckets.keys());
    for (let i = 0; i < overflow && i < keys.length; i++) {
      buckets.delete(keys[i]);
    }
  }
}

export function checkInMemoryRateLimit(
  key: string,
  max: number,
  windowMs: number
): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();

  evictIfNeeded(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (bucket.count >= max) {
    return { allowed: false, retryAfterMs: bucket.resetAt - now };
  }

  bucket.count += 1;
  return { allowed: true };
}