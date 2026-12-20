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
});

export const createOrderSchema = z.object({
  items: z
    .array(orderItemInputSchema)
    .min(1, 'سبد خرید نمی‌تواند خالی باشد')
    .max(50, 'تعداد اقلام سفارش بیش از حد مجاز است'),
  shippingMethod: z
    .enum([
      ShippingMethod.POST,
      ShippingMethod.COURIER,
      ShippingMethod.PICKUP,
    ])
    .default(ShippingMethod.POST),
  paymentMethod: z
    .enum([PaymentMethod.ZIBAL, PaymentMethod.COD])
    .default(PaymentMethod.ZIBAL),
  couponCode: z.string().trim().max(50).optional(),
  // این دو فقط برای سازگاری پذیرفته می‌شوند ولی در سرور نادیده گرفته می‌شوند
  discountAmount: z.coerce.number().int().nonnegative().default(0),
  shippingCost: z.coerce.number().int().nonnegative().default(0),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;