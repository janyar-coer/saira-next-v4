// src/modules/payment/payment.types.ts

export interface ZibalRequestResponse {
  result: number;
  trackId?: number | string;
  message?: string;
}

export interface ZibalVerifyResponse {
  result: number;
  refNumber?: number | string;
  amount?: number;
  cardNumber?: string;
  paidAt?: string;
  message?: string;
  [key: string]: unknown;
}

export interface PaymentInitResult {
  paymentUrl: string;
  trackId: string;
}

export interface VerifyCallbackParams {
  orderCode?: string | null;
  trackId?: string | null;
}

export interface VerifyCallbackResult {
  status: 'success' | 'failed';
  orderCode: string;
}