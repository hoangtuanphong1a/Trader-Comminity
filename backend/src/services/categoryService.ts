import prisma from "../utils/prisma";
import { recordAudit } from "./auditService";
import { ConflictError, NotFoundError } from "../utils/errors";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 100);
}

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "category";
  let candidate = base;
  let i = 1;
  while (await prisma.category.findUnique({ where: { slug: candidate } })) {
    i += 1;
    candidate = `${base}-${i}`;
  }
  return candidate;
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

export async function listCategories(opts: { withCounts?: boolean } = {}) {
  if (opts.withCounts) {
    const cats = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        _count: {
          select: { courses: { where: { deletedAt: null, isActive: true } } },
        },
      },
    });
    return cats;
  }
  return prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
}

export async function createCategory(
  input: { name: string; sortOrder?: number },
  ctx: AuditCtx,
) {
  const slug = await generateUniqueSlug(input.name);
  const cat = await prisma.category.create({
    data: { name: input.name, slug, sortOrder: input.sortOrder ?? 0 },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.category.create",
    targetType: "category",
    targetId: cat.id,
    metadata: { name: cat.name },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return cat;
}

export async function updateCategory(
  id: number,
  input: { name?: string; sortOrder?: number },
  ctx: AuditCtx,
) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Không tìm thấy category");
  const cat = await prisma.category.update({
    where: { id },
    data: {
      name: input.name ?? existing.name,
      sortOrder: input.sortOrder ?? existing.sortOrder,
    },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.category.update",
    targetType: "category",
    targetId: id,
    metadata: input as Record<string, unknown>,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return cat;
}

export async function deleteCategory(id: number, ctx: AuditCtx) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Không tìm thấy category");
  // SetNull will detach courses
  try {
    await prisma.category.delete({ where: { id } });
  } catch {
    throw new ConflictError("Không thể xóa category");
  }
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.category.delete",
    targetType: "category",
    targetId: id,
    metadata: { name: existing.name },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}
