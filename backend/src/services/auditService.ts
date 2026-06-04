import prisma from "../utils/prisma";
import { logger } from "../utils/logger";

export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType?: string;
  targetId?: string | number;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}

export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId !== undefined ? String(entry.targetId) : undefined,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : undefined,
        ip: entry.ip?.slice(0, 45),
        userAgent: entry.userAgent?.slice(0, 500),
      },
    });
  } catch (err) {
    logger.error({ err, entry }, "Failed to record audit log");
  }
}
