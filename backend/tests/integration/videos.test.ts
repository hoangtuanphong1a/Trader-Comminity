import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import {
  createAdmin,
  createStudent,
  disconnect,
  resetDb,
  login,
  createCourse,
  createVideo,
} from "../helpers/db";

const app = createTestApp();

describe("video routes", () => {
  let adminToken: string;
  let studentToken: string;
  let previewId: number;
  let lockedId: number;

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
    adminToken = await login(app, "admin", "Admin@123");
    studentToken = await login(app, "student1", "Student2026");
    const course = await createCourse(app, adminToken, { title: "Khóa video" });
    const preview = await createVideo(app, adminToken, course.id, {
      title: "Preview",
      isFreePreview: true,
    });
    previewId = preview.id;
    const locked = await createVideo(app, adminToken, course.id, { title: "Locked" });
    lockedId = locked.id;
  });

  it("anonymous can watch a free-preview video", async () => {
    const res = await request(app).get(`/api/videos/${previewId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isFreePreview).toBe(true);
    expect(res.body.data.playback).toBeTruthy();
  });

  it("anonymous is forbidden from a non-preview video", async () => {
    const res = await request(app).get(`/api/videos/${lockedId}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("an authenticated user can watch a non-preview video", async () => {
    const res = await request(app)
      .get(`/api/videos/${lockedId}`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.progress).toBeTruthy();
  });

  it("returns 404 for a non-existent video", async () => {
    const res = await request(app).get("/api/videos/999999");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("progress reporting requires authentication", async () => {
    const res = await request(app)
      .post(`/api/videos/${previewId}/progress`)
      .send({ lastPosition: 10, watchSeconds: 10, completed: false });
    expect(res.status).toBe(401);
  });

  it("progress reporting rejects a missing lastPosition (validation)", async () => {
    const res = await request(app)
      .post(`/api/videos/${previewId}/progress`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ watchSeconds: 10 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("records progress for an authenticated user and reflects it on read", async () => {
    const res = await request(app)
      .post(`/api/videos/${previewId}/progress`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ lastPosition: 42, watchSeconds: 42, completed: false });
    expect(res.status).toBe(200);
    expect(res.body.data.saved).toBe(true);

    const get = await request(app)
      .get(`/api/videos/${previewId}`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(get.body.data.progress.lastPosition).toBe(42);
  });
});
