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
} from "../helpers/db";

const app = createTestApp();

describe("admin enrollment management", () => {
  let token: string;
  let studentId: number;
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
    const student = await createStudent();
    studentId = student.id;
    token = await login(app, "admin", "Admin@123");
    const course = await createCourse(app, token, { title: "Khóa gán" });
    courseId = course.id;
  });

  it("creates an enrollment", async () => {
    const res = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    expect(res.status).toBe(201);
    expect(res.body.data.userId).toBe(studentId);
    expect(res.body.data.courseId).toBe(courseId);
  });

  it("rejects a duplicate enrollment with 409", async () => {
    await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    const dup = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("CONFLICT");
  });

  it("rejects an enrollment with missing fields (validation)", async () => {
    const res = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 when enrolling an unknown user", async () => {
    const res = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: 999999, courseId });
    expect(res.status).toBe(404);
  });

  it("lists enrollments filtered by userId", async () => {
    await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    const res = await request(app)
      .get(`/api/admin/enrollments?userId=${studentId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].userId).toBe(studentId);
  });

  it("updates an enrollment's expiry", async () => {
    const created = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    const res = await request(app)
      .put(`/api/admin/enrollments/${created.body.data.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ expiresAt: "2030-01-01T00:00:00.000Z" });
    expect(res.status).toBe(200);
    expect(new Date(res.body.data.expiresAt).getUTCFullYear()).toBe(2030);
  });

  it("deletes an enrollment", async () => {
    const created = await request(app)
      .post("/api/admin/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: studentId, courseId });
    const res = await request(app)
      .delete(`/api/admin/enrollments/${created.body.data.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(true);
  });
});
