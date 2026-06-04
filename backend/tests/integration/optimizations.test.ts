import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";

const app = createTestApp();

describe("path param validation → 400", () => {
  let adminToken: string;

  beforeAll(async () => {
    await resetDb();
  });
  afterAll(async () => {
    await disconnect();
  });
  beforeEach(async () => {
    await resetDb();
    await createAdmin();
    adminToken = await login(app, "admin", "Admin@123");
  });

  it("non-numeric course id is rejected with 400", async () => {
    const res = await request(app).get("/api/courses/abc");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("non-numeric video id is rejected with 400", async () => {
    const res = await request(app).get("/api/videos/abc");
    expect(res.status).toBe(400);
  });

  it("non-numeric admin user id is rejected with 400", async () => {
    const res = await request(app)
      .delete("/api/admin/users/not-a-number")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  it("malformed certificate code is rejected with 400", async () => {
    const res = await request(app).get("/api/certificates/verify/bad_code$$");
    expect(res.status).toBe(400);
  });

  it("a valid numeric id that does not exist still returns 404 (not 400)", async () => {
    const res = await request(app).get("/api/courses/999999");
    expect(res.status).toBe(404);
  });
});

describe("cache headers", () => {
  beforeAll(async () => {
    await resetDb();
  });
  afterAll(async () => {
    await disconnect();
  });

  it("public course list sends a public Cache-Control header", async () => {
    const res = await request(app).get("/api/courses");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toMatch(/public, max-age=\d+/);
  });

  it("category list is cacheable", async () => {
    const res = await request(app).get("/api/categories");
    expect(res.headers["cache-control"]).toMatch(/public, max-age=\d+/);
  });

  it("health check is marked no-store", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("/api/v1 versioned alias", () => {
  beforeAll(async () => {
    await resetDb();
    await createAdmin();
  });
  afterAll(async () => {
    await disconnect();
  });

  it("public endpoints work under /api/v1", async () => {
    const res = await request(app).get("/api/v1/courses");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("auth guards still apply under /api/v1", async () => {
    const res = await request(app).get("/api/v1/admin/users");
    expect(res.status).toBe(401);
  });
});

describe("idempotent activation via PATCH", () => {
  let adminToken: string;
  let studentId: number;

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
    adminToken = await login(app, "admin", "Admin@123");
  });

  it("PATCH /users/:id {isActive:false} is idempotent", async () => {
    const first = await request(app)
      .patch(`/api/admin/users/${studentId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(first.status).toBe(200);
    expect(first.body.data.isActive).toBe(false);

    const second = await request(app)
      .patch(`/api/admin/users/${studentId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(second.status).toBe(200);
    expect(second.body.data.isActive).toBe(false); // same result, not toggled back
  });

  it("PATCH /users/:id supports partial profile update", async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${studentId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ fullName: "Tên PATCH" });
    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe("Tên PATCH");
    expect(res.body.data.isActive).toBe(true); // untouched
  });

  it("legacy PUT /users/:id/toggle-active still works (backward compatible)", async () => {
    const res = await request(app)
      .put(`/api/admin/users/${studentId}/toggle-active`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it("PATCH /courses/:id {isActive:false} hides the course idempotently", async () => {
    const created = await request(app)
      .post("/api/admin/courses")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Khóa PATCH" });
    const courseId = created.body.data.id;

    for (let i = 0; i < 2; i += 1) {
      const res = await request(app)
        .patch(`/api/admin/courses/${courseId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ isActive: false });
      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    }
  });
});
