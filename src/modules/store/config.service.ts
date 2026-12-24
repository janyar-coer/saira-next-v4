// src/modules/store/config.service.ts
import {
  deleteConfigValue,
  getAllConfigValues,
  getConfigValue,
  setConfigValue,
} from './config.repository';

const DEFAULT_FREE_SHIPPING_THRESHOLD = 2_000_000;

/** کلیدهایی که از طریق پنل قابل تنظیم هستند */
export const CONFIG_ALLOWED_KEYS = new Set<string>([
  'site_name',
  'free_shipping_threshold',
  'topbar_text',
  'hero_slides',
  'categories',
]);

export const configService = {
  async get(key: string): Promise<string | null> {
    return getConfigValue(key);
  },

  async set(key: string, value: string | null): Promise<void> {
    if (!CONFIG_ALLOWED_KEYS.has(key)) {
      throw new Error(`Config key "${key}" is not allowed`);
    }
    await setConfigValue(key, value);
  },

  async getAll(): Promise<Record<string, string>> {
    return getAllConfigValues();
  },

  async delete(key: string): Promise<void> {
    await deleteConfigValue(key);
  },

  async getFreeShippingThreshold(): Promise<number> {
    const raw = await getConfigValue('free_shipping_threshold');
    if (!raw) return DEFAULT_FREE_SHIPPING_THRESHOLD;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_FREE_SHIPPING_THRESHOLD;
  },
};