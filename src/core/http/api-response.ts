// src/core/http/api-response.ts
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './app-error';
import { logger } from '@/core/logger/logger';

export function ok<T>(data: T, status = 200) {
  const isObj = data !== null && typeof data === 'object' && !Array.isArray(data);
  const flat = isObj ? (data as Record<string, unknown>) : {};

  return NextResponse.json(
    { ...flat, ok: true, data },
    { status }
  );
}

export function fail(error: AppError) {
  return NextResponse.json(
    {
      ok: false,
      error: error.message,
      code: error.code,
      data: null,
    },
    { status: error.status }
  );
}

export function handleError(err: unknown) {
  if (err instanceof AppError) {
    return fail(err);
  }

  if (err instanceof ZodError) {
    const message = err.issues[0]?.message || 'داده‌های ورودی نامعتبر است';
    return fail(new AppError(message, 400, 'VALIDATION_ERROR'));
  }

  logger.error('Unhandled API error', {
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });

  return fail(AppError.internal());
}