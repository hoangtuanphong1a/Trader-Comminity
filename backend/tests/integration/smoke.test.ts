import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";

const app = createTestApp();

describe("smoke", () => {
  it("health check returns 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("unknown route returns a 404 with the standard error shape", async () => {
    const res = await request(app).get("/api/this-does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
    expect(res.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});

// A representative slice of admin routes: every one must reject anonymous (401)
// and non-admin (403) callers.
const ADMIN_ROUTES: Array<{ method: "get" | "post" | "put" | "delete"; path: string }> = [
  { method: "get", path: "/api/admin/dashboard/overview" },
  { method: "get", path: "/api/admin/users" },
  { method: "post", path: "/api/admin/users" },
  { method: "get", path: "/api/admin/courses" },
  { method: "get", path: "/api/admin/categories" },
  { method: "get", path: "/api/admin/enrollments" },
  { method: "get", path: "/api/admin/settings" },
];

describe("admin authorization matrix", () => {
  let studentToken: string;

  beforeAll(async () => {
    await resetDb();
  });
  beforeEach(async () => {
    await resetDb();
    await createAdmin();
    await createStudent();
    studentToken = await login(app, "student1", "Student2026");
  });
  afterAll(async () => {
    await disconnect();
  });

  for (const route of ADMIN_ROUTES) {
    it(`${route.method.toUpperCase()} ${route.path} → 401 without a token`, async () => {
      const res = await request(app)[route.method](route.path);
      expect(res.status).toBe(401);
    });

    it(`${route.method.toUpperCase()} ${route.path} → 403 for a non-admin`, async () => {
      const res = await request(app)
        [route.method](route.path)
        .set("Authorization", `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });
  }
});
