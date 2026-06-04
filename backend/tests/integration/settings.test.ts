import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";

const app = createTestApp();

describe("settings routes", () => {
  let adminToken: string;
  let studentToken: string;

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
  });

  it("public settings endpoint returns 200", async () => {
    const res = await request(app).get("/api/settings");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("/settings/public returns 200", async () => {
    const res = await request(app).get("/api/settings/public");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("admin can read all settings", async () => {
    const res = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("admin updates whitelisted settings and they persist", async () => {
    const update = await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ site_name: "Trader Pro", support_email: "help@trader.local" });
    expect(update.status).toBe(200);

    const read = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(read.body.data.site_name).toBe("Trader Pro");
    expect(read.body.data.support_email).toBe("help@trader.local");
  });

  it("rejects an invalid email in settings (validation)", async () => {
    const res = await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ support_email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("zalo QR returns a PNG once a phone is configured", async () => {
    await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ zalo_phone: "0901234567" });
    const res = await request(app).get("/api/settings/zalo-qr.png");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/image\/png/);
  });

  it("zalo QR returns 404 when nothing is configured", async () => {
    const res = await request(app).get("/api/settings/zalo-qr.png");
    expect(res.status).toBe(404);
  });

  it("non-admin cannot update settings", async () => {
    const res = await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ site_name: "Hack" });
    expect(res.status).toBe(403);
  });
});
