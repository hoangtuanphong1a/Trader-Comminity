import { format } from "@fast-csv/format";
import { Response } from "express";
import prisma from "./prismaProxy";

// Note: this small file just re-exports; using a proxy file lets us avoid circular import warnings.
export async function streamUsersCsv(res: Response): Promise<void> {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="users-${Date.now()}.csv"`);
  // BOM so Excel detects UTF-8
  res.write("﻿");

  const stream = format({ headers: true });
  stream.pipe(res);

  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      fullName: true,
      username: true,
      role: true,
      phone: true,
      email: true,
      isActive: true,
      mustChangePassword: true,
      twoFactorEnabled: true,
      lastLoginAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  for (const u of users) {
    stream.write({
      ID: u.id,
      "Họ tên": u.fullName,
      Username: u.username,
      Role: u.role,
      SĐT: u.phone ?? "",
      Email: u.email ?? "",
      "Hoạt động": u.isActive ? "true" : "false",
      "Phải đổi mật khẩu": u.mustChangePassword ? "true" : "false",
      "2FA": u.twoFactorEnabled ? "true" : "false",
      "Đăng nhập gần nhất": u.lastLoginAt?.toISOString() ?? "",
      "Tạo lúc": u.createdAt.toISOString(),
    });
  }

  stream.end();
}
