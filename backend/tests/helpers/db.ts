import prisma from "../../src/utils/prisma";
import bcrypt from "bcryptjs";
import request from "supertest";
import sharp from "sharp";
import type { Express } from "express";

/**
 * Wipes mutable rows so each integration test runs against a known state.
 * The schema/migrations live in MySQL, run `prisma migrate dev` before tests.
 */
export async function resetDb() {
  // Order matters because of FK constraints
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.loginAttempt.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.certificate.deleteMany(),
    prisma.userVideo.deleteMany(),
    prisma.userCourse.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.video.deleteMany(),
    prisma.course.deleteMany(),
    prisma.category.deleteMany(),
    prisma.user.deleteMany(),
    prisma.setting.deleteMany(),
  ]);
}

export async function createAdmin(
  overrides: Partial<{ username: string; password: string; email: string }> = {},
) {
  const username = overrides.username ?? "admin";
  const password = overrides.password ?? "Admin@123";
  const hash = await bcrypt.hash(password, 10);
  return prisma.user.create({
    data: {
      fullName: "Quản trị viên",
      username,
      password: hash,
      role: "admin",
      isActive: true,
      mustChangePassword: false,
      email: overrides.email,
    },
  });
}

export async function createStudent(
  overrides: Partial<{ username: string; password: string; email: string }> = {},
) {
  const username = overrides.username ?? "student1";
  const password = overrides.password ?? "Student2026";
  const hash = await bcrypt.hash(password, 10);
  return prisma.user.create({
    data: {
      fullName: "Học viên",
      username,
      password: hash,
      role: "user",
      isActive: true,
      mustChangePassword: false,
      email: overrides.email,
    },
  });
}

export async function disconnect() {
  await prisma.$disconnect();
}

// ─────────────────── Shared API helpers ───────────────────

/** Log in through the real route and return the access token. */
export async function login(
  app: Express,
  username: string,
  password: string,
): Promise<string> {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ username, password });
  return res.body?.data?.accessToken as string;
}

/** Create a category via the admin API; returns the created row. */
export async function createCategory(
  app: Express,
  token: string,
  overrides: Partial<{ name: string; sortOrder: number }> = {},
) {
  const res = await request(app)
    .post("/api/admin/categories")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: overrides.name ?? "Forex", ...overrides });
  return res.body.data;
}

/** Create a course via the admin API; returns the created row. */
export async function createCourse(
  app: Express,
  token: string,
  overrides: Partial<{
    title: string;
    description: string;
    categoryId: number;
    thumbnail: string;
  }> = {},
) {
  const res = await request(app)
    .post("/api/admin/courses")
    .set("Authorization", `Bearer ${token}`)
    .send({
      title: overrides.title ?? "Khóa test",
      description: overrides.description ?? "Mô tả khóa test",
      ...overrides,
    });
  return res.body.data;
}

/** Add a video to a course via the admin API; returns the created row. */
export async function createVideo(
  app: Express,
  token: string,
  courseId: number,
  overrides: Partial<{
    title: string;
    videoUrl: string;
    isFreePreview: boolean;
    durationSeconds: number;
  }> = {},
) {
  const res = await request(app)
    .post(`/api/admin/courses/${courseId}/videos`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      title: overrides.title ?? "Bài học",
      videoUrl: overrides.videoUrl ?? "https://example.com/v.mp4",
      ...overrides,
    });
  return res.body.data;
}

/** A small, valid PNG buffer for upload tests. */
export async function pngFixture(): Promise<Buffer> {
  return sharp({
    create: {
      width: 16,
      height: 16,
      channels: 3,
      background: { r: 10, g: 120, b: 200 },
    },
  })
    .png()
    .toBuffer();
}
