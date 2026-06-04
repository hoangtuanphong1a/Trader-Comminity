import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";

const app = createTestApp();

describe("category routes", () => {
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

  it("public can list categories", async () => {
    await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Forex" });
    const res = await request(app).get("/api/categories");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
  });

  it("admin creates a category with an auto-generated slug", async () => {
    const res = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Forex Cơ Bản" });
    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe("forex-co-ban");
  });

  it("rejects category creation without a name (validation)", async () => {
    const res = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("duplicate names get distinct slugs (no conflict)", async () => {
    const first = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Crypto" });
    const second = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Crypto" });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.slug).toBe("crypto");
    expect(second.body.data.slug).toBe("crypto-2");
  });

  it("admin updates a category", async () => {
    const created = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Cũ" });
    const res = await request(app)
      .put(`/api/admin/categories/${created.body.data.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Mới" });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Mới");
  });

  it("admin deletes a category", async () => {
    const created = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Xóa Đi" });
    const del = await request(app)
      .delete(`/api/admin/categories/${created.body.data.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(del.status).toBe(200);
    expect(del.body.data.deleted).toBe(true);

    const list = await request(app).get("/api/categories");
    expect(list.body.data.find((c: any) => c.id === created.body.data.id)).toBeUndefined();
  });

  it("returns 404 when updating a non-existent category", async () => {
    const res = await request(app)
      .put("/api/admin/categories/999999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "X" });
    expect(res.status).toBe(404);
  });

  it("non-admin cannot create a category", async () => {
    const res = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ name: "Lén" });
    expect(res.status).toBe(403);
  });
});
