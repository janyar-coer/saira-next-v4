// src/core/security/password.ts
import bcrypt from 'bcryptjs';

const ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string | null | undefined
): Promise<boolean> {
  if (!hash) return false;
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

export function validatePasswordStrength(pw: string): {
  ok: boolean;
  message?: string;
} {
  if (!pw || pw.length < 8) {
    return { ok: false, message: 'رمز عبور باید حداقل ۸ کاراکتر باشد' };
  }
  if (pw.length > 72) {
    return { ok: false, message: 'رمز عبور طولانی‌تر از حد مجاز است' };
  }
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return { ok: false, message: 'رمز عبور باید شامل حرف و عدد باشد' };
  }
  return { ok: true };
}