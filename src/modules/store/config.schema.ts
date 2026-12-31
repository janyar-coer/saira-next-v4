// src/modules/store/config.schema.ts
import { z } from 'zod';

const heroSlideSchema = z.object({
  title: z.string().trim().min(1).max(255),
  subtitle: z.string().trim().max(500).default(''),
  image: z.string().trim().min(1).max(500),
  ctaText: z.string().trim().max(100).default('مشاهده محصولات'),
});

const categorySchema = z.object({
  slug: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(100),
  image: z.string().trim().min(1).max(500),
});

export const patchSettingsSchema = z
  .object({
    site_name: z.string().trim().min(1).max(120).optional(),
    free_shipping_threshold: z.coerce.number().int().nonnegative().optional(),
    reservation_expiry_minutes: z.coerce.number().int().min(1).max(1440).optional(),
    topbar_text: z.string().trim().max(500).optional(),
    hero_slides: z.array(heroSlideSchema).max(10).optional(),
    categories: z.array(categorySchema).max(30).optional(),
    popup_enabled: z.boolean().optional(),
    popup_title: z.string().trim().max(255).optional(),
    popup_body: z.string().trim().max(2000).optional(),
    popup_image: z.string().trim().max(500).optional(),
    popup_cta_text: z.string().trim().max(100).optional(),
    popup_cta_url: z.string().trim().max(500).optional(),
    popup_frequency: z.enum(['session', 'day', 'always']).optional(),
    popup_delay_seconds: z.coerce.number().int().min(0).max(60).optional(),
    popup_version: z.coerce.number().int().min(1).optional(),
  })
  .strict();

export type PatchSettingsInput = z.infer<typeof patchSettingsSchema>;