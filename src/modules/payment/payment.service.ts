// src/modules/payment/payment.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { getEnv } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '@/domain/enums';
import {
  findOrderByCode,
  findOrderById,
  findOrderByIdForUpdate,
} from '@/modules/order/order.repository';
import { orderService } from '@/modules/order/order.service';
import { zibalGateway } from './zibal.gateway';
import {
  findOrderByTrackId,
  savePendingOrderTrackId,
} from './payment.repository';
import type {
  PaymentInitResult,
  VerifyCallbackParams,
  VerifyCallbackResult,
} from './payment.types';

function toGatewayAmount(amountInDbUnit: number): number {
  const env = getEnv();
  return env.AMOUNT_UNIT === 'toman'
    ? Math.round(amountInDbUnit * 10)
    : Math.round(amountInDbUnit);
}

function fromGatewayAmount(amountRial: number): number {
  const env = getEnv();
  return env.AMOUNT_UNIT === 'toman'
    ? Math.round(amountRial / 10)
    : Math.round(amountRial);
}

export const paymentService = {
  async initPayment(
    orderId: number,
    userId: number | null
  ): Promise<PaymentInitResult> {
    const order = await findOrderById(orderId);
    if (!order) throw AppError.notFound('سفارش یافت نشد');

    if (userId !== null && order.userId !== userId) {
      throw AppError.notFound('سفارش یافت نشد');
    }

    if (order.paymentMethod !== PaymentMethod.ZIBAL) {
      throw AppError.badRequest('روش پرداخت این سفارش آنلاین نیست');
    }

    if (
      order.status !== OrderStatus.PENDING ||
      order.paymentStatus !== PaymentStatus.PENDING
    ) {
      throw AppError.conflict('این سفارش قابل پرداخت نیست');
    }

    // محافظت جدید: رزرو باید فعال و منقضی‌نشده باشد
    if (order.reservationStatus !== 'active') {
      throw AppError.conflict(
        'رزرو این سفارش فعال نیست؛ لطفاً سفارش جدید ثبت کنید'
      );
    }
    

    const env = getEnv();
    const callbackUrl = `${env.APP_URL.replace(/\/+$/, '')}/api/payment/verify`;
    const amountRial = toGatewayAmount(order.totalAmount);

    const { trackId } = await zibalGateway.request({
      amountRial,
      callbackUrl,
      orderId: order.orderCode,
      description: `پرداخت سفارش ${order.orderCode}`,
    });

    const saved = await savePendingOrderTrackId(order.id, trackId);
    if (!saved) {
      throw AppError.conflict('وضعیت سفارش تغییر کرده است؛ دوباره تلاش کنید');
    }

    return {
      paymentUrl: `https://gateway.zibal.ir/start/${trackId}`,
      trackId,
    };
  },

  async verifyCallback(
    params: VerifyCallbackParams
  ): Promise<VerifyCallbackResult> {
    const preview = params.orderCode
      ? await findOrderByCode(params.orderCode)
      : params.trackId
        ? await findOrderByTrackId(params.trackId)
        : null;

    if (!preview) throw AppError.notFound('سفارش یافت نشد');

    return withTransaction(async (conn) => {
      const order = await findOrderByIdForUpdate(conn, preview.id);
      if (!order) throw AppError.notFound('سفارش یافت نشد');

      if (order.paymentMethod !== PaymentMethod.ZIBAL) {
        throw AppError.conflict('روش پرداخت این سفارش آنلاین نیست');
      }

      // قبلاً پرداخت شده → Idempotent
      if (order.paymentStatus === PaymentStatus.PAID) {
        return { status: 'success', orderCode: order.orderCode };
      }

      // سفارش لغو یا ناموفق → دیگر قابل پرداخت نیست
      if (
        order.status === OrderStatus.CANCELLED ||
        order.status === OrderStatus.FAILED
      ) {
        // اگر سفارش cancelled شده ولی رزرو expired_paid شده (پرداخت بعد از انقضا)، Idempotent است
        if (order.reservationStatus === 'expired_paid') {
          return { status: 'failed', orderCode: order.orderCode };
        }
        return { status: 'failed', orderCode: order.orderCode };
      }

      const trackId = (params.trackId || order.trackId || '').trim();
      if (!trackId) throw AppError.badRequest('شناسه تراکنش نامعتبر است');

      const z = await zibalGateway.verify(trackId);
      const successResult = z.result === 100 || z.result === 201;

      if (successResult) {
        if (typeof z.amount !== 'number') {
          logger.error('Zibal verify missing amount', {
            trackId,
            result: z.result,
          });
          throw AppError.internal('پاسخ نامعتبر از درگاه پرداخت');
        }

        const expectedRial = toGatewayAmount(order.totalAmount);
        if (z.amount !== expectedRial) {
          logger.error('Zibal amount mismatch', {
            orderId: order.id,
            orderCode: order.orderCode,
            trackId,
            expectedRial,
            receivedRial: z.amount,
          });
          throw AppError.conflict('مبلغ پرداخت با مبلغ سفارش مطابقت ندارد');
        }

        const paidInDbUnit = fromGatewayAmount(z.amount);

        const res = await orderService.confirmPaymentSuccess(
          conn,
          order.id,
          trackId,
          paidInDbUnit
        );

        // اگر مغایرت ثبت شد (expired_paid)، به کاربر «failed» نشان می‌دهیم
        if (res.order.reservationStatus === 'expired_paid') {
          return { status: 'failed', orderCode: order.orderCode };
        }

        return { status: 'success', orderCode: order.orderCode };
      }

      logger.warn('Zibal payment unsuccessful', {
        orderCode: order.orderCode,
        trackId,
        result: z.result,
        message: z.message,
      });

      const definiteFailure = z.result === 202 || z.result === 203;
      if (definiteFailure && order.trackId && order.trackId === trackId) {
        await orderService.confirmPaymentFailure(conn, order.id, trackId);
      }

      return { status: 'failed', orderCode: order.orderCode };
    });
  },
};