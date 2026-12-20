// src/core/http/app-error.ts
export class AppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 400, code = 'BAD_REQUEST') {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }

  static badRequest(message = 'درخواست نامعتبر است') {
    return new AppError(message, 400, 'BAD_REQUEST');
  }
  static unauthorized(message = 'احراز هویت انجام نشده') {
    return new AppError(message, 401, 'UNAUTHORIZED');
  }
  static notFound(message = 'موردی یافت نشد') {
    return new AppError(message, 404, 'NOT_FOUND');
  }
  static conflict(message = 'وضعیت تکراری یا نامعتبر') {
    return new AppError(message, 409, 'CONFLICT');
  }
  static internal(message = 'خطای داخلی سرور') {
    return new AppError(message, 500, 'INTERNAL_ERROR');
  }
}