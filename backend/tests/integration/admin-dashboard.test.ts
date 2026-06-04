import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";

const app = createTestApp();

describe("admin dashboard", () => {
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
    await createStudent();
    token = await login(app, "admin", "Admin@123");
  });

  it("overview returns the system counts", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard/overview")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("userCount");
    expect(res.body.data).toHaveProperty("courseCount");
    expect(res.body.data).toHaveProperty("enrollmentCount");
  });

  it("timeseries returns data for the requested window", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard/timeseries?days=7")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.days).toBe(7);
  });

  it("top-courses responds with an array", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard/top-courses")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("legacy dashboard endpoint responds", async () => {
    const res = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
