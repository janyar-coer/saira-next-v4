// src/modules/seller/seller.guard.ts
import { AppError } from '@/core/http/app-error';
import { requireUser } from '@/modules/auth/auth.guard';
import type { UserDTO } from '@/modules/auth/auth.types';
import { findSellerByUserId } from './seller.repository';
import type { SellerDTO } from './seller.types';

export async function requireApprovedSeller(): Promise<{
  user: UserDTO;
  seller: SellerDTO;
}> {
  const user = await requireUser();
  const seller = await findSellerByUserId(user.id);

  if (!seller || seller.status !== 'approved') {
    throw new AppError(
      'دسترسی فروشنده تاییدشده لازم است',
      403,
      'FORBIDDEN'
    );
  }

  return { user, seller };
}