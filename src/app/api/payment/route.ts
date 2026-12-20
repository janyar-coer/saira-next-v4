// src/app/api/payment/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { getOptionalUser } from '@/modules/auth/auth.guard';
import { paymentService } from '@/modules/payment/payment.service';

const bodySchema = z.object({
  orderId: z.coerce.number().int().positive(),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());
    const user = await getOptionalUser();

    const result = await paymentService.initPayment(
      body.orderId,
      user ? user.id : null
    );

    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}