// src/modules/auth/auth.schema.ts
import { z } from 'zod';

export const verifyStoreOtpSchema = z.object({
  phone: z.string().min(1),
  code: z.string().length(5, 'کد تایید باید ۵ رقمی باشد'),
  challenge: z.string().min(10),
});

export const panelLoginPasswordSchema = z.object({
  mode: z.literal('password'),
  phone: z.string().min(1),
  password: z.string().min(8, 'رمز عبور حداقل ۸ کاراکتر است'),
});

export const panelLoginOtpSchema = z.object({
  mode: z.literal('otp'),
  phone: z.string().min(1),
  code: z.string().length(5, 'کد تایید باید ۵ رقمی باشد'),
  challenge: z.string().min(10),
});

export const panelLoginSchema = z.discriminatedUnion('mode', [
  panelLoginPasswordSchema,
  panelLoginOtpSchema,
]);

export const claimAdminSchema = z.object({
  password: z.string().min(8, 'رمز عبور حداقل ۸ کاراکتر است'),
});