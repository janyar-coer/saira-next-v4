// src/core/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  APP_URL: z.string().url(),
  AMOUNT_UNIT: z.enum(['toman', 'rial']).default('toman'),

  AUTH_SECRET: z.string().min(32),

  PANEL_AUTH_SECRET: z.string().min(32).optional(),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().optional().default(''),
  DB_NAME: z.string().min(1),

  // کنسول جدید ملی‌پیامک (استفاده‌شده در melipayamak.provider.ts)
  MELIPAYAMAK_CONSOLE_TOKEN: z.string().min(10),
  MELIPAYAMAK_OTP_WITH: z.preprocess(
    (v) => {
      if (v === undefined || v === null || v === '') return undefined;
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : undefined;
    },
    z.number().int().positive().optional()
  ),

  ZIBAL_MERCHANT: z.string().min(1),

  CRON_SECRET: z.string().min(16).optional(),

  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (i) => `${i.path.join('.')}: ${i.message}`
    );
    console.error('❌ Invalid environment variables:\n' + issues.join('\n'));
    throw new Error('Environment variables are not configured correctly.');
  }

  cached = parsed.data;
  return cached;
}

/**
 * راز مخصوص پنل. اگر در env ست نشده باشد، ورود به پنل باید خطا دهد.
 * (عمداً از AUTH_SECRET جدا نگه داشته شده تا نشست فروشگاه و پنل به هم وصل نشوند.)
 */
export function getPanelSecret(): string {
  const env = getEnv();
  if (!env.PANEL_AUTH_SECRET) {
    throw new Error(
      'PANEL_AUTH_SECRET is not configured. Panel login is disabled.'
    );
  }
  return env.PANEL_AUTH_SECRET;
}