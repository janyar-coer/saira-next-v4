// src/modules/sms/sms.types.ts

export interface MelipayamakSendResult {
  success: boolean;
  httpStatus: number;
  rawResponse: unknown;
  recId?: string | number | null;
  errorMessage?: string;
}

export interface SendOtpResult {
  challenge: string;
  expiresInSeconds: number;
}