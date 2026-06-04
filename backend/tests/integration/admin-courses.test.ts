import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, disconnect, resetDb, login, createCourse } from "../helpers/db";

const app = createTestApp();

describe("admin course & video management", () => {
  let token: string;

  beforeAll(async () => {
    await resetDb();
  });
  afterAll(async () => {
    await disconnect();
  });
  beforeEach(async () => {
    await resetDb();
    await createAdmin();
    token = await login(app, "admin", "Admin@123");
  });

  // ─────────────────── Courses ───────────────────

  it("creates a course", async () => {
    const res = await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Khóa mới", description: "mô tả" });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe("Khóa mới");
    expect(res.body.data.slug).toBeTruthy();
  });

  it("rejects a course without a title (validation)", async () => {
    const res = await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({ description: "thiếu tiêu đề" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("lists courses with pagination", async () => {
    await createCourse(app, token, { title: "A" });
    await createCourse(app, token, { title: "B" });
    const res = await request(app)
      .get("/api/admin/courses?page=1&pageSize=10")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(2);
    expect(res.body.data.pagination.total).toBe(2);
  });

  it("gets a course detail", async () => {
    const course = await createCourse(app, token, { title: "Chi tiết" });
    const res = await request(app)
      .get(`/api/admin/courses/${course.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(course.id);
  });

  it("returns 404 for a missing course detail", async () => {
    const res = await request(app)
      .get("/api/admin/courses/999999")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("updates a course", async () => {
    const course = await createCourse(app, token, { title: "Cũ" });
    const res = await request(app)
      .put(`/api/admin/courses/${course.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Đã sửa" });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe("Đã sửa");
  });

  it("toggles a course active flag", async () => {
    const course = await createCourse(app, token, { title: "Toggle" });
    const res = await request(app)
      .put(`/api/admin/courses/${course.id}/toggle-active`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isActive).toBe(false);
  });

  it("soft-deletes a course", async () => {
    const course = await createCourse(app, token, { title: "Xóa" });
    const del = await request(app)
      .delete(`/api/admin/courses/${course.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);
    const after = await request(app)
      .get(`/api/admin/courses/${course.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(after.status).toBe(404);
  });

  // ─────────────────── Videos ───────────────────

  it("auto-detects the YouTube provider", async () => {
    const course = await createCourse(app, token, { title: "YT" });
    const res = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Bài", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe("youtube");
    expect(res.body.data.providerId).toBe("dQw4w9WgXcQ");
  });

  it("auto-detects the Vimeo provider", async () => {
    const course = await createCourse(app, token, { title: "VM" });
    const res = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Bài", videoUrl: "https://vimeo.com/123456789" });
    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe("vimeo");
    expect(res.body.data.providerId).toBe("123456789");
  });

  it("treats a raw mp4 URL as the 'url' provider", async () => {
    const course = await createCourse(app, token, { title: "RAW" });
    const res = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Bài", videoUrl: "https://cdn.example.com/lesson.mp4" });
    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe("url");
  });

  it("honours an explicit cloudflare provider", async () => {
    const course = await createCourse(app, token, { title: "CF" });
    const res = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Bài", videoUrl: "abc123streamid", provider: "cloudflare" });
    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe("cloudflare");
  });

  it("rejects a video without a title (validation)", async () => {
    const course = await createCourse(app, token, { title: "NoTitle" });
    const res = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ videoUrl: "https://x/a.mp4" });
    expect(res.status).toBe(400);
  });

  it("updates a video", async () => {
    const course = await createCourse(app, token, { title: "Up" });
    const created = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Trước", videoUrl: "https://x/a.mp4" });
    const res = await request(app)
      .put(`/api/admin/videos/${created.body.data.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Sau" });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe("Sau");
  });

  it("deletes a video", async () => {
    const course = await createCourse(app, token, { title: "Del" });
    const created = await request(app)
      .post(`/api/admin/courses/${course.id}/videos`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Bài", videoUrl: "https://x/a.mp4" });
    const res = await request(app)
      .delete(`/api/admin/videos/${created.body.data.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(true);
  });

  it("returns 404 when updating a missing video", async () => {
    const res = await request(app)
      .put("/api/admin/videos/999999")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "X" });
    expect(res.status).toBe(404);
  });
});
