// src/app/api/payment/request/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { paymentService } from '@/modules/payment/payment.service';

const bodySchema = z.object({
  orderId: z.coerce.number().int().positive(),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());

    // TODO(auth): در مرحله احراز هویت، userId کاربر لاگین‌شده اینجا پاس داده شود
    const result = await paymentService.initPayment(body.orderId, null);

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}