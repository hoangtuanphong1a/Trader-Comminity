import prisma from "../utils/prisma";
import { recordAudit } from "./auditService";
import { revokeAllSessions } from "./tokenService";

export interface BulkCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

export async function bulkToggleUsers(
  userIds: number[],
  setActive: boolean,
  ctx: BulkCtx,
) {
  if (userIds.length === 0) return { affected: 0 };
  const result = await prisma.user.updateMany({
    where: {
      id: { in: userIds },
      deletedAt: null,
      // Don't accidentally lock yourself out
      NOT: { id: ctx.actorId },
    },
    data: { isActive: setActive },
  });
  if (!setActive) {
    await Promise.all(userIds.filter((id) => id !== ctx.actorId).map(revokeAllSessions));
  }
  await recordAudit({
    actorId: ctx.actorId,
    action: setActive ? "admin.user.bulk_unlock" : "admin.user.bulk_lock",
    metadata: { ids: userIds, count: result.count },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return { affected: result.count };
}

export async function bulkDeleteUsers(userIds: number[], ctx: BulkCtx) {
  const ids = userIds.filter((id) => id !== ctx.actorId);
  if (ids.length === 0) return { affected: 0 };
  const result = await prisma.user.updateMany({
    where: { id: { in: ids }, deletedAt: null },
    data: { deletedAt: new Date(), isActive: false },
  });
  await Promise.all(ids.map(revokeAllSessions));
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.user.bulk_delete",
    metadata: { ids, count: result.count },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return { affected: result.count };
}
