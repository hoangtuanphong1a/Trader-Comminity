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

describe("certificate routes", () => {
  let studentToken: string;
  let code: string;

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
    const adminToken = await login(app, "admin", "Admin@123");
    studentToken = await login(app, "student1", "Student2026");

    // Build a 1-video course and complete it so a certificate is auto-issued.
    const course = await createCourse(app, adminToken, { title: "Khóa có chứng chỉ" });
    const video = await createVideo(app, adminToken, course.id, { title: "Bài duy nhất" });
    await request(app)
      .post(`/api/videos/${video.id}/progress`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ lastPosition: 100, watchSeconds: 100, completed: true });

    const mine = await request(app)
      .get("/api/certificates/mine")
      .set("Authorization", `Bearer ${studentToken}`);
    code = mine.body.data.items[0].code;
  });

  it("requires authentication for /mine", async () => {
    const res = await request(app).get("/api/certificates/mine");
    expect(res.status).toBe(401);
  });

  it("lists the student's certificates", async () => {
    const res = await request(app)
      .get("/api/certificates/mine")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].code).toMatch(/^TC-\d{2}-[A-F0-9]{12}$/);
  });

  it("verifies a real certificate code", async () => {
    const res = await request(app).get(`/api/certificates/verify/${code}`);
    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.certificate.code).toBe(code);
  });

  it("returns valid:false for a bogus code", async () => {
    const res = await request(app).get("/api/certificates/verify/TC-99-DEADBEEF0000");
    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(false);
  });

  it("streams the certificate PDF", async () => {
    const res = await request(app).get(`/api/certificates/${code}.pdf`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/pdf/);
    expect(res.body.length).toBeGreaterThan(500);
  });

  it("returns 404 for a missing certificate PDF", async () => {
    const res = await request(app).get("/api/certificates/TC-99-DEADBEEF0000.pdf");
    expect(res.status).toBe(404);
  });
});
