import prisma from "../utils/prisma";
import { recordAudit } from "./auditService";

const PUBLIC_KEYS = new Set([
  "zalo_phone",
  "zalo_oa_url",
  "site_name",
  "site_tagline",
  "support_email",
]);

const ALLOWED_KEYS = new Set([
  ...PUBLIC_KEYS,
  "email_welcome_template",
  "certificate_signer",
]);

export async function getPublicSettings(): Promise<Record<string, string>> {
  const rows = await prisma.setting.findMany({
    where: { key: { in: Array.from(PUBLIC_KEYS) } },
  });
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const rows = await prisma.setting.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

export async function updateSettings(
  values: Record<string, string>,
  ctx: AuditCtx,
): Promise<Record<string, string>> {
  const entries = Object.entries(values).filter(([k]) => ALLOWED_KEYS.has(k));
  if (entries.length === 0) return getAllSettings();

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        update: { value, updatedBy: ctx.actorId },
        create: { key, value, updatedBy: ctx.actorId },
      }),
    ),
  );

  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.settings.update",
    metadata: { keys: entries.map(([k]) => k) },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  return getAllSettings();
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}
