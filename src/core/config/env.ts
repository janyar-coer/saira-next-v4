// src/core/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  APP_URL: z.string().url(),
  AMOUNT_UNIT: z.enum(['toman', 'rial']).default('toman'),

  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET باید حداقل ۳۲ کاراکتر باشد'),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().optional().default(''),
  DB_NAME: z.string().min(1),

  MELIPAYAMAK_API_KEY: z.string().min(1),
  MELIPAYAMAK_OTP_BODY_ID: z.string().regex(/^\d+$/),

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