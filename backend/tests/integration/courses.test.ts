import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb } from "../helpers/db";
import prisma from "../../src/utils/prisma";

const app = createTestApp();

describe("public + admin course flow", () => {
  let adminToken: string;
  let studentToken: string;
  let courseId: number;

  beforeAll(async () => {
    await resetDb();
  });
  afterAll(async () => {
    await disconnect();
  });

  beforeEach(async () => {
    await resetDb();
    await createAdmin();
    await createStudent();
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    adminToken = adminLogin.body.data.accessToken;
    const studentLogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "student1", password: "Student2026" });
    studentToken = studentLogin.body.data.accessToken;

    const c = await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Forex 101", description: "Intro" });
    courseId = c.body.data.id;
  });

  it("anonymous can list active courses", async () => {
    const res = await request(app).get("/api/courses");
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].title).toBe("Forex 101");
  });

  it("hidden courses are excluded from public list", async () => {
    await request(app)
      .put(`/api/admin/courses/${courseId}/toggle-active`)
      .set("Authorization", `Bearer ${adminToken}`);
    const res = await request(app).get("/api/courses");
    expect(res.body.data.items.length).toBe(0);
  });

  it("YouTube URL is auto-detected as provider on video create", async () => {
    const res = await request(app)
      .post(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Bài 1",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      });
    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe("youtube");
    expect(res.body.data.providerId).toBe("dQw4w9WgXcQ");
  });

  it("non-preview video is forbidden for anonymous viewers", async () => {
    const v = await request(app)
      .post(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Bài 1", videoUrl: "https://example.com/v.mp4" });
    const res = await request(app).get(`/api/videos/${v.body.data.id}`);
    expect(res.status).toBe(403);
  });

  it("preview video is reachable anonymously", async () => {
    const v = await request(app)
      .post(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Preview",
        videoUrl: "https://example.com/v.mp4",
        isFreePreview: true,
      });
    const res = await request(app).get(`/api/videos/${v.body.data.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isFreePreview).toBe(true);
  });

  it("video progress -> course completion -> certificate auto-issued", async () => {
    const titles = ["Bài 1", "Bài 2"];
    const videoIds: number[] = [];
    for (const title of titles) {
      const v = await request(app)
        .post(`/api/admin/courses/${courseId}/videos`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ title, videoUrl: "https://example.com/v.mp4" });
      videoIds.push(v.body.data.id);
    }

    for (const id of videoIds) {
      const r = await request(app)
        .post(`/api/videos/${id}/progress`)
        .set("Authorization", `Bearer ${studentToken}`)
        .send({ lastPosition: 600, watchSeconds: 600, completed: true });
      expect(r.status).toBe(200);
    }

    const me = await request(app)
      .get("/api/courses/me/list")
      .set("Authorization", `Bearer ${studentToken}`);
    const mine = me.body.data.items[0];
    expect(mine.completionPercent).toBe(100);
    expect(mine.certificate).toBeTruthy();
    expect(mine.certificate.code).toMatch(/^TC-\d{2}-[A-F0-9]{12}$/);

    // PDF endpoint streams a PDF
    const pdf = await request(app).get(`/api/certificates/${mine.certificate.code}.pdf`);
    expect(pdf.status).toBe(200);
    expect(pdf.headers["content-type"]).toMatch(/application\/pdf/);
    expect(pdf.body.length).toBeGreaterThan(500);

    // verify endpoint
    const v = await request(app).get(`/api/certificates/verify/${mine.certificate.code}`);
    expect(v.body.data.valid).toBe(true);
  });

  it("admin video reorder updates sortOrder atomically", async () => {
    const v1 = await request(app)
      .post(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "A", videoUrl: "https://x/a.mp4" });
    const v2 = await request(app)
      .post(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "B", videoUrl: "https://x/b.mp4" });

    const reorder = await request(app)
      .put("/api/admin/videos/reorder")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        videos: [
          { id: v2.body.data.id, sortOrder: 1 },
          { id: v1.body.data.id, sortOrder: 2 },
        ],
      });
    expect(reorder.status).toBe(200);

    const list = await request(app)
      .get(`/api/admin/courses/${courseId}/videos`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(list.body.data[0].id).toBe(v2.body.data.id);
    expect(list.body.data[1].id).toBe(v1.body.data.id);
  });

  it("public list supports pagination", async () => {
    // beforeEach already created 1 course; add 2 more → 3 total
    for (const t of ["Course B", "Course C"]) {
      await request(app)
        .post("/api/admin/courses")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ title: t });
    }
    const page1 = await request(app).get("/api/courses?page=1&pageSize=2");
    expect(page1.status).toBe(200);
    expect(page1.body.data.items.length).toBe(2);
    expect(page1.body.data.pagination.total).toBe(3);
    expect(page1.body.data.pagination.totalPages).toBe(2);

    const page2 = await request(app).get("/api/courses?page=2&pageSize=2");
    expect(page2.body.data.items.length).toBe(1);
  });

  it("public list supports search by title", async () => {
    await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Crypto Mastery" });
    const res = await request(app).get("/api/courses?search=Crypto");
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].title).toBe("Crypto Mastery");
  });

  it("public list can be filtered by categoryId", async () => {
    const cat = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Phái sinh" });
    const categoryId = cat.body.data.id;
    await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Có category", categoryId });

    const res = await request(app).get(`/api/courses?categoryId=${categoryId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].categoryId).toBe(categoryId);
  });

  it("course detail returns 404 for a hidden course", async () => {
    await request(app)
      .put(`/api/admin/courses/${courseId}/toggle-active`)
      .set("Authorization", `Bearer ${adminToken}`);
    const res = await request(app).get(`/api/courses/${courseId}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("course detail returns 404 for a non-existent id", async () => {
    const res = await request(app).get("/api/courses/999999");
    expect(res.status).toBe(404);
  });

  it("GET /courses/me/list requires authentication", async () => {
    const res = await request(app).get("/api/courses/me/list");
    expect(res.status).toBe(401);
  });
});

afterAll(async () => {
  // ensure no dangling prisma in this file's scope
  await prisma.$disconnect();
});
