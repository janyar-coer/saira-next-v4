// src/core/security/audit.ts
import { getPool } from '@/core/db/connection';
import { logger } from '@/core/logger/logger';

export interface AuditEntry {
  userId?: number | null;
  action: string;
  entityType?: string;
  entityId?: string | number;
  metadata?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}

export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    await getPool().execute(
      `INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, metadata_json, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.userId ?? null,
        entry.action,
        entry.entityType ?? null,
        entry.entityId !== undefined ? String(entry.entityId) : null,
        entry.metadata ? JSON.stringify(entry.metadata) : null,
        entry.ip ?? null,
        entry.userAgent ?? null,
      ]
    );
  } catch (err) {
    logger.error('audit write failed', {
      message: err instanceof Error ? err.message : String(err),
      action: entry.action,
    });
  }
}

export function getRequestMeta(req: Request): {
  ip: string | null;
  userAgent: string | null;
} {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded
    ? forwarded.split(',')[0].trim()
    : req.headers.get('x-real-ip') || null;
  return {
    ip,
    userAgent: req.headers.get('user-agent') || null,
  };
}