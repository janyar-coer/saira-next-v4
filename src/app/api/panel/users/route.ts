import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { normalizePhone } from '@/lib/auth';
import {
  ensurePanelTablesAndOwner,
  getCurrentPanelUser,
  hashPassword,
  isOwner,
  logAudit,
  verifyPassword,
} from '@/lib/panel-auth';

export async function GET(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json({ ok: false, error: 'فقط مدیر اصلی دسترسی دارد' }, { status: 403 });
    }

    const pool = getPool();
    const [users]: any = await pool.query(
      'SELECT `id`, `username`, `display_name`, `phone`, `role`, `is_active`, `created_at` FROM `panel_users` ORDER BY `id` ASC'
    );
    const [logs]: any = await pool.query(
      'SELECT `id`, `username`, `action`, `details`, `created_at` FROM `audit_logs` ORDER BY `id` DESC LIMIT 30'
    );

    return NextResponse.json({ ok: true, users: users || [], logs: logs || [] });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'خطای سرور' }, { status: 500 });
  }
}

// ایجاد فروشنده یا اپراتور جدید توسط مدیر اصلی
export async function POST(req: Request) {
  try {
    await ensurePanelTablesAndOwner();
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json(
        { ok: false, error: 'فقط مدیر اصلی مجوز ایجاد کاربر دارد' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const username = String(body.username || '').trim();
    const displayName = String(body.display_name || username).trim();
    const phone = normalizePhone(body.phone || '');
    const password = String(body.password || '');
    const role = body.role === 'operator' ? 'operator' : body.role === 'seller' ? 'seller' : '';

    if (!username || username.length < 3) {
      return NextResponse.json(
        { ok: false, error: 'نام کاربری حداقل باید ۳ کاراکتر باشد' },
        { status: 400 }
      );
    }
    if (!role) {
      return NextResponse.json(
        { ok: false, error: 'نقش کاربر باید فروشنده یا اپراتور باشد' },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { ok: false, error: 'رمز عبور حداقل باید ۶ کاراکتر باشد' },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [dup]: any = await pool.query(
      'SELECT `id` FROM `panel_users` WHERE LOWER(`username`) = LOWER(?) LIMIT 1',
      [username]
    );
    if (dup?.length) {
      return NextResponse.json({ ok: false, error: 'این نام کاربری قبلاً ثبت شده است' }, { status: 409 });
    }

    const passwordHash = hashPassword(password);
    const [res]: any = await pool.query(
      `INSERT INTO \`panel_users\` (\`username\`, \`display_name\`, \`phone\`, \`password_hash\`, \`role\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [username, displayName, phone, passwordHash, role]
    );

    await logAudit(
      currentUser.id,
      currentUser.username,
      'create_panel_user',
      `user=${username}, role=${role}`
    );

    return NextResponse.json({
      ok: true,
      user: {
        id: res.insertId,
        username,
        display_name: displayName,
        phone,
        role,
        is_active: 1,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'خطا در ایجاد کاربر' }, { status: 500 });
  }
}

// ویرایش کاربر زیرمجموعه توسط مدیر اصلی OR ویرایش مشخصات/رمز خود کاربر
export async function PUT(req: Request) {
  try {
    await ensurePanelTablesAndOwner();
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }

    const body = await req.json();
    const pool = getPool();

    // حالت ۱: تغییر مشخصات یا رمز عبور خود کاربر فعلی
    if (body.selfUpdate) {
      const newUsername = String(body.username || currentUser.username).trim();
      const newDisplayName = String(body.display_name || currentUser.display_name).trim();
      const newPhone = body.phone !== undefined ? normalizePhone(body.phone) : currentUser.phone;
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!newUsername || newUsername.length < 3) {
        return NextResponse.json({ ok: false, error: 'نام کاربری نامعتبر است' }, { status: 400 });
      }

      const [rows]: any = await pool.query(
        'SELECT * FROM `panel_users` WHERE `id` = ? LIMIT 1',
        [currentUser.id]
      );
      const dbUser = rows?.[0];
      if (!dbUser) {
        return NextResponse.json({ ok: false, error: 'کاربر یافت نشد' }, { status: 404 });
      }

      const [dup]: any = await pool.query(
        'SELECT `id` FROM `panel_users` WHERE LOWER(`username`) = LOWER(?) AND `id` != ? LIMIT 1',
        [newUsername, currentUser.id]
      );
      if (dup?.length) {
        return NextResponse.json({ ok: false, error: 'این نام کاربری تکراری است' }, { status: 409 });
      }

      let nextPasswordHash = dbUser.password_hash;
      if (newPassword) {
        if (!currentPassword || !verifyPassword(currentPassword, dbUser.password_hash)) {
          return NextResponse.json(
            { ok: false, error: 'رمز عبور فعلی صحیح نیست' },
            { status: 400 }
          );
        }
        if (newPassword.length < 6) {
          return NextResponse.json(
            { ok: false, error: 'رمز عبور جدید حداقل باید ۶ کاراکتر باشد' },
            { status: 400 }
          );
        }
        nextPasswordHash = hashPassword(newPassword);
      }

      await pool.query(
        `UPDATE \`panel_users\`
         SET \`username\` = ?, \`display_name\` = ?, \`phone\` = ?, \`password_hash\` = ?
         WHERE \`id\` = ?`,
        [newUsername, newDisplayName, newPhone, nextPasswordHash, currentUser.id]
      );

      await logAudit(currentUser.id, newUsername, 'update_self_profile');

      return NextResponse.json({
        ok: true,
        user: {
          id: currentUser.id,
          username: newUsername,
          display_name: newDisplayName,
          phone: newPhone,
          role: currentUser.role,
        },
      });
    }

    // حالت ۲: مدیریت کاربر دیگر توسط مدیر اصلی
    if (!isOwner(currentUser.role)) {
      return NextResponse.json({ ok: false, error: 'فقط مدیر اصلی مجاز است' }, { status: 403 });
    }

    const targetId = Number(body.id);
    if (!targetId) {
      return NextResponse.json({ ok: false, error: 'شناسه کاربر نامعتبر است' }, { status: 400 });
    }

    const [targetRows]: any = await pool.query(
      'SELECT * FROM `panel_users` WHERE `id` = ? LIMIT 1',
      [targetId]
    );
    const target = targetRows?.[0];
    if (!target) {
      return NextResponse.json({ ok: false, error: 'کاربر یافت نشد' }, { status: 404 });
    }

    const nextActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : target.is_active;
    const nextRole =
      target.role === 'owner'
        ? 'owner'
        : body.role === 'operator'
        ? 'operator'
        : 'seller';
    const nextPhone = body.phone !== undefined ? normalizePhone(body.phone) : target.phone;
    const nextDisplay =
      body.display_name !== undefined ? String(body.display_name).trim() : target.display_name;
    const nextHash =
      body.password && String(body.password).length >= 6
        ? hashPassword(String(body.password))
        : target.password_hash;

    await pool.query(
      `UPDATE \`panel_users\`
       SET \`display_name\` = ?, \`phone\` = ?, \`role\` = ?, \`is_active\` = ?, \`password_hash\` = ?
       WHERE \`id\` = ?`,
      [nextDisplay, nextPhone, nextRole, nextActive, nextHash, targetId]
    );

    await logAudit(
      currentUser.id,
      currentUser.username,
      'update_panel_user',
      `targetId=${targetId}, active=${nextActive}, role=${nextRole}`
    );

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'خطا در ویرایش کاربر' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json({ ok: false, error: 'فقط مدیر اصلی مجاز است' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get('id'));
    if (!id || id === currentUser.id) {
      return NextResponse.json(
        { ok: false, error: 'امکان حذف حساب خودتان وجود ندارد' },
        { status: 400 }
      );
    }

    const pool = getPool();
    await pool.query("DELETE FROM `panel_users` WHERE `id` = ? AND `role` != 'owner'", [id]);
    await logAudit(currentUser.id, currentUser.username, 'delete_panel_user', `targetId=${id}`);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'خطا در حذف کاربر' }, { status: 500 });
  }
}