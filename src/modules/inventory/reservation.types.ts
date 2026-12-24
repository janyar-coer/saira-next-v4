// src/modules/inventory/reservation.types.ts

export interface ReserveItemInput {
  productId: number;
  productTitle: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface ReservedItem extends ReserveItemInput {
  skuId: number;
}