import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import fs from "fs/promises";
import path from "path";
import { createTestApp } from "../helpers/app";
import {
  createAdmin,
  createStudent,
  disconnect,
  resetDb,
  login,
  pngFixture,
} from "../helpers/db";

const app = createTestApp();

describe("admin thumbnail upload", () => {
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

  it("uploads a PNG and returns a webp URL", async () => {
    const png = await pngFixture();
    const res = await request(app)
      .post("/api/admin/uploads/thumbnail")
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("file", png, { filename: "thumb.png", contentType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body.data.url).toMatch(/\/uploads\/thumbnails\/.+\.webp$/);
    expect(res.body.data.bytes).toBeGreaterThan(0);

    // Clean up the artifact this test wrote to the real uploads dir
    const written = path.resolve(process.cwd(), res.body.data.url.replace(/^\//, ""));
    await fs.unlink(written).catch(() => undefined);
  });

  it("rejects a non-image file", async () => {
    const res = await request(app)
      .post("/api/admin/uploads/thumbnail")
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("file", Buffer.from("hello world"), {
        filename: "note.txt",
        contentType: "text/plain",
      });
    expect(res.status).toBe(400);
  });

  it("rejects a request with no file", async () => {
    const res = await request(app)
      .post("/api/admin/uploads/thumbnail")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  it("requires authentication", async () => {
    const png = await pngFixture();
    const res = await request(app)
      .post("/api/admin/uploads/thumbnail")
      .attach("file", png, { filename: "thumb.png", contentType: "image/png" });
    expect(res.status).toBe(401);
  });

  it("forbids a non-admin uploader", async () => {
    const png = await pngFixture();
    const res = await request(app)
      .post("/api/admin/uploads/thumbnail")
      .set("Authorization", `Bearer ${studentToken}`)
      .attach("file", png, { filename: "thumb.png", contentType: "image/png" });
    expect(res.status).toBe(403);
  });
});
