// src/modules/order/order.types.ts
import type { RowDataPacket } from 'mysql2/promise';
import type {
  OrderStatusType,
  PaymentMethodType,
  PaymentStatusType,
  ShippingMethodType,
} from '@/domain/enums';

export interface OrderRow extends RowDataPacket {
  id: number;
  order_code: string;
  user_id: number | null;
  subtotal: number | string;
  discount_amount: number | string;
  shipping_cost: number | string;
  total_amount: number | string;
  shipping_method: ShippingMethodType;
  payment_method: PaymentMethodType;
  track_id: string | null;
  status: OrderStatusType;
  payment_status: PaymentStatusType;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow extends RowDataPacket {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number | string;
  total_price: number | string;
  created_at: string;
}

export interface OrderItemDTO {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderDTO {
  id: number;
  orderCode: string;
  userId: number | null;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  shippingMethod: ShippingMethodType;
  paymentMethod: PaymentMethodType;
  trackId: string | null;
  status: OrderStatusType;
  paymentStatus: PaymentStatusType;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderWithItemsDTO extends OrderDTO {
  items: OrderItemDTO[];
}

export function toOrderDTO(row: OrderRow): OrderDTO {
  return {
    id: Number(row.id),
    orderCode: row.order_code,
    userId: row.user_id !== null ? Number(row.user_id) : null,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    shippingCost: Number(row.shipping_cost),
    totalAmount: Number(row.total_amount),
    shippingMethod: row.shipping_method,
    paymentMethod: row.payment_method,
    trackId: row.track_id,
    status: row.status,
    paymentStatus: row.payment_status,
    paidAt: row.paid_at,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function toOrderItemDTO(row: OrderItemRow): OrderItemDTO {
  return {
    id: Number(row.id),
    orderId: Number(row.order_id),
    productId: Number(row.product_id),
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    totalPrice: Number(row.total_price),
  };
}