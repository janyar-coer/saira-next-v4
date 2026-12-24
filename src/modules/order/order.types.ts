// src/modules/order/order.types.ts
import type { RowDataPacket } from 'mysql2/promise';
import type {
  OrderStatusType,
  PaymentMethodType,
  PaymentStatusType,
  ReservationStatusType,
  ShippingMethodType,
} from '@/domain/enums';

export interface OrderRow extends RowDataPacket {
  id: number;
  order_code: string;
  user_id: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  shipping_province: string | null;
  shipping_city: string | null;
  shipping_address: string | null;
  shipping_postal: string | null;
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
  reservation_status: ReservationStatusType;
  reservation_expires_at: string | null;
  reservation_converted_at: string | null;
  reservation_released_at: string | null;
  needs_reconciliation: number;
  reconciliation_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow extends RowDataPacket {
  id: number;
  order_id: number;
  product_id: number;
  sku_id: number | null;
  product_title: string | null;
  size: string;
  color: string;
  quantity: number;
  unit_price: number | string;
  total_price: number | string;
  created_at: string;
}

export interface OrderItemDTO {
  id: number;
  orderId: number;
  productId: number;
  skuId: number | null;
  productTitle: string | null;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderDTO {
  id: number;
  orderCode: string;
  userId: number | null;
  customerName: string | null;
  customerPhone: string | null;
  shippingProvince: string | null;
  shippingCity: string | null;
  shippingAddress: string | null;
  shippingPostal: string | null;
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
  reservationStatus: ReservationStatusType;
  reservationExpiresAt: string | null;
  reservationConvertedAt: string | null;
  reservationReleasedAt: string | null;
  needsReconciliation: boolean;
  reconciliationNote: string | null;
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
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    shippingProvince: row.shipping_province,
    shippingCity: row.shipping_city,
    shippingAddress: row.shipping_address,
    shippingPostal: row.shipping_postal,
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
    reservationStatus: row.reservation_status,
    reservationExpiresAt: row.reservation_expires_at,
    reservationConvertedAt: row.reservation_converted_at,
    reservationReleasedAt: row.reservation_released_at,
    needsReconciliation: Boolean(row.needs_reconciliation),
    reconciliationNote: row.reconciliation_note,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function toOrderItemDTO(row: OrderItemRow): OrderItemDTO {
  return {
    id: Number(row.id),
    orderId: Number(row.order_id),
    productId: Number(row.product_id),
    skuId: row.sku_id !== null ? Number(row.sku_id) : null,
    productTitle: row.product_title,
    size: row.size || '',
    color: row.color || '',
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    totalPrice: Number(row.total_price),
  };
}