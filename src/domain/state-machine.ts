// src/domain/state-machine.ts
import { AppError } from '@/core/http/app-error';
import { OrderStatus, type OrderStatusType } from '@/domain/enums';

const ALLOWED_TRANSITIONS: Record<OrderStatusType, OrderStatusType[]> = {
  [OrderStatus.PENDING]: [
    OrderStatus.PAID,
    OrderStatus.FAILED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PAID]: [
    OrderStatus.PROCESSING,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PROCESSING]: [
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.SHIPPED]: [
    OrderStatus.DELIVERED,
  ],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.FAILED]: [
    OrderStatus.PENDING,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CANCELLED]: [],
};

export function canTransitionOrderStatus(
  from: OrderStatusType,
  to: OrderStatusType
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertOrderTransition(
  from: OrderStatusType,
  to: OrderStatusType
): void {
  if (from === to) return;
  if (!canTransitionOrderStatus(from, to)) {
    throw AppError.conflict(
      `تغییر وضعیت سفارش از «${from}» به «${to}» مجاز نیست`
    );
  }
}