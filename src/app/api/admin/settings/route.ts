// src/app/api/admin/settings/route.ts
import { ok, handleError } from '@/core/http/api-response';
import { assertSameOrigin } from '@/core/http/origin-guard';
import { getRequestMeta, writeAudit } from '@/core/security/audit';
import { requirePermission } from '@/modules/auth/auth.guard';
import { Permission } from '@/domain/enums';
import { configService } from '@/modules/store/config.service';
import { patchSettingsSchema } from '@/modules/store/config.schema';

export async function GET() {
  try {
    await requirePermission(Permission.SETTINGS_VIEW);
    const settings = await configService.getParsedSettings();
    return ok({ settings });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requirePermission(Permission.SETTINGS_MANAGE);
    const body = patchSettingsSchema.parse(await req.json());
    const updates = Object.entries(body).filter(([, v]) => v !== undefined);
    if (updates.length === 0) return ok({ updated: 0 });

    for (const [key, value] of updates) {
      let serialized: string;
      if (typeof value === 'boolean') serialized = value ? '1' : '0';
      else if (typeof value === 'number') serialized = String(value);
      else if (typeof value === 'object' && value !== null) serialized = JSON.stringify(value);
      else serialized = String(value);
      await configService.set(key, serialized);
    }

    const popupKeys = [
      'popup_enabled', 'popup_title', 'popup_body', 'popup_image',
      'popup_cta_text', 'popup_cta_url', 'popup_frequency', 'popup_delay_seconds',
    ];
    const popupChanged = updates.some(([k]) => popupKeys.includes(k));
    if (popupChanged && !('popup_version' in body)) {
      const curRaw = await configService.get('popup_version');
      const cur = Number(curRaw) || 0;
      await configService.set('popup_version', String(cur + 1));
    }

    const meta = getRequestMeta(req);
    await writeAudit({
      userId: user.id,
      action: 'settings_update',
      entityType: 'store_config',
      metadata: { keys: updates.map(([k]) => k) },
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    const settings = await configService.getParsedSettings();
    return ok({ updated: updates.length, settings });
  } catch (err) {
    return handleError(err);
  }
}