// src/modules/store/config.service.ts
import { AppError } from '@/core/http/app-error';
import {
  deleteConfigValue,
  getAllConfigValues,
  getConfigValue,
  setConfigValue,
} from './config.repository';

const DEFAULT_FREE_SHIPPING_THRESHOLD = 2_000_000;

export const CONFIG_ALLOWED_KEYS = new Set<string>([
  'site_name',
  'free_shipping_threshold',
  'reservation_expiry_minutes',
  'topbar_text',
  'hero_slides',
  'categories',
  'popup_enabled',
  'popup_title',
  'popup_body',
  'popup_image',
  'popup_cta_text',
  'popup_cta_url',
  'popup_frequency',
  'popup_delay_seconds',
  'popup_version',
]);

export const JSON_CONFIG_KEYS = new Set<string>(['hero_slides', 'categories']);
export const NUMBER_CONFIG_KEYS = new Set<string>([
  'free_shipping_threshold',
  'reservation_expiry_minutes',
  'popup_delay_seconds',
  'popup_version',
]);
export const BOOLEAN_CONFIG_KEYS = new Set<string>(['popup_enabled']);

export interface ParsedSettings {
  [key: string]: unknown;
}

export const configService = {
  async get(key: string): Promise<string | null> {
    return getConfigValue(key);
  },

  async set(key: string, value: string | null): Promise<void> {
    if (!CONFIG_ALLOWED_KEYS.has(key)) {
      throw new AppError(`کلید تنظیمات «${key}» مجاز نیست`, 400, 'INVALID_CONFIG_KEY');
    }
    await setConfigValue(key, value);
  },

  async getAll(): Promise<Record<string, string>> {
    return getAllConfigValues();
  },

  async delete(key: string): Promise<void> {
    if (!CONFIG_ALLOWED_KEYS.has(key)) {
      throw new AppError(`کلید تنظیمات «${key}» مجاز نیست`, 400, 'INVALID_CONFIG_KEY');
    }
    await deleteConfigValue(key);
  },

  async getFreeShippingThreshold(): Promise<number> {
    const raw = await getConfigValue('free_shipping_threshold');
    if (!raw) return DEFAULT_FREE_SHIPPING_THRESHOLD;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_FREE_SHIPPING_THRESHOLD;
  },

  async getReservationExpiryMinutes(): Promise<number> {
    const raw = await getConfigValue('reservation_expiry_minutes');
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.min(n, 24 * 60) : 20;
  },

  async getParsedSettings(): Promise<ParsedSettings> {
    const raw = await getAllConfigValues();
    const out: ParsedSettings = {};
    for (const key of Array.from(CONFIG_ALLOWED_KEYS)) {
      if (!(key in raw)) continue;
      const val = raw[key];
      if (JSON_CONFIG_KEYS.has(key)) {
        try { out[key] = JSON.parse(val); } catch { out[key] = null; }
      } else if (NUMBER_CONFIG_KEYS.has(key)) {
        const n = Number(val);
        out[key] = Number.isFinite(n) ? n : null;
      } else if (BOOLEAN_CONFIG_KEYS.has(key)) {
        out[key] = val === '1' || val === 'true';
      } else {
        out[key] = val;
      }
    }
    return out;
  },
};