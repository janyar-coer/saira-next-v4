// src/modules/order/order.schema.ts
import { z } from 'zod';
import { PaymentMethod, ShippingMethod } from '@/domain/enums';

export const orderItemInputSchema = z.object({
  productId: z.coerce.number().int().positive('شناسه محصول نامعتبر است'),
  quantity: z.coerce
    .number()
    .int()
    .positive('تعداد محصول باید حداقل ۱ باشد')
    .max(1000, 'تعداد محصول بیش از حد مجاز است'),
  size: z.string().trim().max(60).default(''),
  color: z.string().trim().max(60).default(''),
});

export const createOrderSchema = z.object({
  items: z
    .array(orderItemInputSchema)
    .min(1, 'سبد خرید نمی‌تواند خالی باشد')
    .max(50, 'تعداد اقلام سفارش بیش از حد مجاز است'),

  shippingMethod: z
    .enum([ShippingMethod.POST, ShippingMethod.COURIER])
    .default(ShippingMethod.POST),
  paymentMethod: z
    .enum([PaymentMethod.ZIBAL])
    .default(PaymentMethod.ZIBAL),

  couponCode: z.string().trim().max(50).optional(),

  // اطلاعات گیرنده و آدرس
  customerName: z.string().trim().min(2, 'نام گیرنده را وارد کنید').max(120),
  customerPhone: z
    .string()
    .trim()
    .regex(/^09\d{9}$/, 'شماره موبایل گیرنده معتبر نیست'),
  shippingProvince: z.string().trim().min(2, 'استان را وارد کنید').max(60),
  shippingCity: z.string().trim().min(2, 'شهر را وارد کنید').max(60),
  shippingAddress: z.string().trim().min(5, 'نشانی کامل را وارد کنید').max(500),
  shippingPostal: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'کد پستی باید دقیقاً ۱۰ رقم باشد'),

  // فیلدهای legacy — در سرور نادیده گرفته می‌شوند
  discountAmount: z.coerce.number().int().nonnegative().default(0),
  shippingCost: z.coerce.number().int().nonnegative().default(0),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;