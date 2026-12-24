// src/modules/seller/seller.schema.ts
import { z } from 'zod';

export const createSellerSchema = z.object({
  phone: z.string().trim().min(10, 'شماره موبایل معتبر نیست'),
  fullName: z.string().trim().min(2).max(120).optional(),
  shopName: z.string().trim().min(2, 'نام فروشگاه حداقل ۲ کاراکتر است').max(150),
  password: z.string().min(8, 'رمز عبور حداقل ۸ کاراکتر است').optional(),
  autoApprove: z.boolean().optional().default(false),
});

export const updateSellerSchema = z.object({
  shopName: z.string().trim().min(2).max(150).optional(),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export const listSellersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export type CreateSellerInput = z.infer<typeof createSellerSchema>;
export type UpdateSellerInput = z.infer<typeof updateSellerSchema>;
export type ListSellersQuery = z.infer<typeof listSellersQuerySchema>;