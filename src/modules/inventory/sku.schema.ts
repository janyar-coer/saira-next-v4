// src/modules/inventory/sku.schema.ts
import { z } from 'zod';

export const createSkuSchema = z.object({
  size: z.string().trim().max(60).default(''),
  color: z.string().trim().max(60).default(''),
  skuCode: z.string().trim().max(100).nullable().optional(),
  priceOverride: z.coerce.number().int().nonnegative().nullable().optional(),
  stockQuantity: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateSkuSchema = z.object({
  skuCode: z.string().trim().max(100).nullable().optional(),
  priceOverride: z.coerce.number().int().nonnegative().nullable().optional(),
  stockQuantity: z.coerce.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

export type CreateSkuInput = z.infer<typeof createSkuSchema>;
export type UpdateSkuInput = z.infer<typeof updateSkuSchema>;