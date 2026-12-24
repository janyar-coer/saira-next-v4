// src/domain/enums.ts

export const UserRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  OPERATOR: 'operator',
  SELLER: 'seller',
  CUSTOMER: 'customer',
} as const;
export type UserRoleType = (typeof UserRole)[keyof typeof UserRole];

export const SellerStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;
export type SellerStatusType = (typeof SellerStatus)[keyof typeof SellerStatus];

export const OrderStatus = {
  PENDING: 'pending',
  PAID: 'paid',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
} as const;
export type OrderStatusType = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;
export type PaymentStatusType = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  ZIBAL: 'zibal',
  /** @deprecated در مرحله ۷ حذف می‌شود */
  COD: 'cod',
} as const;
export type PaymentMethodType = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const ShippingMethod = {
  POST: 'post',
  COURIER: 'courier',
  /** @deprecated در مرحله ۷ حذف می‌شود */
  PICKUP: 'pickup',
} as const;
export type ShippingMethodType = (typeof ShippingMethod)[keyof typeof ShippingMethod];

/** مجوزهای قابل‌اعطا به admin/operator */
export const Permission = {
  PRODUCTS_VIEW: 'products:view',
  PRODUCTS_MANAGE: 'products:manage',
  ORDERS_VIEW: 'orders:view',
  ORDERS_MANAGE: 'orders:manage',
  USERS_VIEW: 'users:view',
  USERS_MANAGE: 'users:manage',
  SELLERS_VIEW: 'sellers:view',
  SELLERS_MANAGE: 'sellers:manage',
  MAGAZINE_VIEW: 'magazine:view',
  MAGAZINE_MANAGE: 'magazine:manage',
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_MANAGE: 'settings:manage',
  STATS_VIEW: 'stats:view',
  AUDIT_VIEW: 'audit:view',
} as const;
export type PermissionType = (typeof Permission)[keyof typeof Permission];
// ... (بقیه‌ی کد فعلی بدون تغییر)

export const ReservationStatus = {
  ACTIVE: 'active',
  CONVERTED: 'converted',
  RELEASED: 'released',
  EXPIRED_PAID: 'expired_paid',
} as const;
export type ReservationStatusType =
  (typeof ReservationStatus)[keyof typeof ReservationStatus];

export const InventoryEntryType = {
  RESERVE: 'reserve',
  RELEASE: 'release',
  CONVERT: 'convert',
  ADJUSTMENT: 'adjustment',
  RESTOCK: 'restock',
} as const;
export type InventoryEntryTypeType =
  (typeof InventoryEntryType)[keyof typeof InventoryEntryType];