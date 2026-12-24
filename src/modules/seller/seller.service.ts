// src/modules/seller/seller.service.ts
import { AppError } from '@/core/http/app-error';
import { withTransaction } from '@/core/db/transaction';
import { hashPassword, validatePasswordStrength } from '@/core/security/password';
import { normalizePhone } from '@/modules/auth/otp-challenge';
import {
  createUserByPhone,
  findUserByPhone,
  findUserByPhoneInternal,
  findUserById,
  findUserByIdInternal,
  setUserRole,
  updatePassword,
} from '@/modules/auth/auth.repository';
import {
  deleteSeller,
  findSellerById,
  findSellerByUserId,
  insertSeller,
  listSellers,
  updateSellerShopName,
  updateSellerStatus,
} from './seller.repository';
import type { SellerDTO, SellerStatus } from './seller.types';
import type { CreateSellerInput, UpdateSellerInput } from './seller.schema';

export const sellerService = {
  async list(filter: { page?: number; limit?: number; status?: string }) {
    return listSellers({
      page: filter.page ?? 1,
      limit: filter.limit ?? 20,
      status: filter.status,
    });
  },

  async getById(id: number): Promise<SellerDTO> {
    const seller = await findSellerById(id);
    if (!seller) throw AppError.notFound('فروشنده یافت نشد');
    return seller;
  },

  /**
   * ایجاد فروشنده از پنل ادمین.
   * - اگر کاربر با این شماره وجود نداشته باشد، ساخته می‌شود.
   * - اگر وجود داشته باشد و customer باشد، به seller ارتقا می‌یابد.
   * - اگر فروشنده‌ی دیگری متصل باشد، خطا.
   * - اگر رمز داده شود، برای کاربر ست می‌شود.
   */
  async create(input: CreateSellerInput): Promise<SellerDTO> {
    const phone = normalizePhone(input.phone);

    if (input.password) {
      const check = validatePasswordStrength(input.password);
      if (!check.ok) throw AppError.badRequest(check.message || 'رمز عبور نامعتبر است');
    }

    return withTransaction(async (conn) => {
      // پیدا کردن یا ساختن کاربر
      let userId: number;
      let existing = await findUserByPhoneInternal(phone, conn);

      if (!existing) {
        userId = await createUserByPhone(conn, phone, 'seller');
      } else {
        if (!existing.isActive) {
          throw AppError.conflict('این کاربر غیرفعال است');
        }
        if (existing.role === 'owner' || existing.role === 'admin' || existing.role === 'operator') {
          throw AppError.conflict('این کاربر نقش مدیریتی دارد و نمی‌تواند فروشنده شود');
        }
        userId = existing.id;
      }

      // چک نکردن فروشنده تکراری
      const existingSeller = await findSellerByUserId(userId, conn);
      if (existingSeller) {
        throw AppError.conflict('این کاربر قبلاً به‌عنوان فروشنده ثبت شده است');
      }

      // ست کردن نقش seller (اگر قبلاً نبود)
      if (!existing || existing.role !== 'seller') {
        await setUserRole(userId, 'seller', conn);
      }

      // ست کردن رمز در صورت ارائه
      if (input.password) {
        const hash = await hashPassword(input.password);
        await updatePassword(userId, hash, conn);
      }

      // ساخت رکورد فروشنده
      const status: SellerStatus = input.autoApprove ? 'approved' : 'pending';
      const sellerId = await insertSeller(conn, {
        userId,
        shopName: input.shopName,
        status,
      });

      const seller = await findSellerById(sellerId, conn);
      if (!seller) throw AppError.internal('خطا در بازیابی فروشنده');
      return seller;
    });
  },

  async update(id: number, input: UpdateSellerInput): Promise<SellerDTO> {
    return withTransaction(async (conn) => {
      const seller = await findSellerById(id, conn);
      if (!seller) throw AppError.notFound('فروشنده یافت نشد');

      if (input.shopName !== undefined) {
        await updateSellerShopName(conn, id, input.shopName);
      }
      if (input.status !== undefined) {
        await updateSellerStatus(conn, id, input.status);
      }

      const updated = await findSellerById(id, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی فروشنده');
      return updated;
    });
  },

  async updateStatus(id: number, status: SellerStatus): Promise<SellerDTO> {
    return withTransaction(async (conn) => {
      const seller = await findSellerById(id, conn);
      if (!seller) throw AppError.notFound('فروشنده یافت نشد');
      await updateSellerStatus(conn, id, status);
      const updated = await findSellerById(id, conn);
      if (!updated) throw AppError.internal('خطا در بازیابی فروشنده');
      return updated;
    });
  },

  async delete(id: number): Promise<{ deleted: true; id: number }> {
    return withTransaction(async (conn) => {
      const seller = await findSellerById(id, conn);
      if (!seller) throw AppError.notFound('فروشنده یافت نشد');
      await deleteSeller(conn, id);
      return { deleted: true, id };
    });
  },
};