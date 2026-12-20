// src/app/api/sms/send/route.ts
import { z } from 'zod';
import { ok, handleError } from '@/core/http/api-response';
import { smsService } from '@/modules/sms/sms.service';

const bodySchema = z.object({
  phone: z.string().min(1, 'شماره موبایل الزامی است'),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());
    const result = await smsService.sendOtp(body.phone);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}