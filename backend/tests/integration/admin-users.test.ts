import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb } from "../helpers/db";

const app = createTestApp();

async function loginAs(username: string, password: string) {
  const res = await request(app).post("/api/auth/login").send({ username, password });
  return res.body.data.accessToken as string;
}

describe("admin user routes", () => {
  beforeAll(async () => {
    await resetDb();
  });
  beforeEach(async () => {
    await resetDb();
  });
  afterAll(async () => {
    await disconnect();
  });

  it("non-admin cannot access /api/admin/users", async () => {
    await createAdmin();
    await createStudent();
    const token = await loginAs("student1", "Student2026");
    const res = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("admin lists users with pagination", async () => {
    await createAdmin();
    await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .get("/api/admin/users?page=1&pageSize=10")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(2);
    expect(res.body.data.pagination.total).toBe(2);
  });

  it("admin creates user with strong password", async () => {
    await createAdmin();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "New Student",
        username: "newone",
        password: "Strong2026",
        email: "new@test.local",
        role: "user",
      });
    expect(res.status).toBe(201);
    expect(res.body.data.mustChangePassword).toBe(true);
    expect(res.body.data.username).toBe("newone");
  });

  it("admin cannot create user with weak password", async () => {
    await createAdmin();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "X",
        username: "weakone",
        password: "abc",
        role: "user",
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("admin cannot create duplicate username", async () => {
    await createAdmin();
    await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${token}`)
      .send({
        fullName: "Dup",
        username: "student1",
        password: "Strong2026",
        role: "user",
      });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("soft-deletes a user (does not appear in list afterward)", async () => {
    const admin = await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const del = await request(app)
      .delete(`/api/admin/users/${student.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);

    const list = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${token}`);
    expect(list.body.data.items.find((u: any) => u.id === student.id)).toBeUndefined();
    expect(list.body.data.items.find((u: any) => u.id === admin.id)).toBeDefined();
  });

  it("admin cannot delete themselves", async () => {
    const admin = await createAdmin();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .delete(`/api/admin/users/${admin.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(409);
  });

  it("bulk toggle locks users and skips current admin", async () => {
    const admin = await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .post("/api/admin/users/bulk/toggle")
      .set("Authorization", `Bearer ${token}`)
      .send({ ids: [admin.id, student.id], active: false });
    expect(res.status).toBe(200);
    expect(res.body.data.affected).toBe(1);

    const { default: prisma } = await import("../../src/utils/prisma");
    const after = await prisma.user.findMany();
    expect(after.find((u) => u.id === admin.id)!.isActive).toBe(true);
    expect(after.find((u) => u.id === student.id)!.isActive).toBe(false);
  });

  it("admin updates a user's profile", async () => {
    await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .put(`/api/admin/users/${student.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ fullName: "Tên Mới", email: "moi@test.local" });
    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe("Tên Mới");
    expect(res.body.data.email).toBe("moi@test.local");
  });

  it("admin resets a user's password and the user can log in with it", async () => {
    await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const reset = await request(app)
      .put(`/api/admin/users/${student.id}/password`)
      .set("Authorization", `Bearer ${token}`)
      .send({ password: "Reset@2026" });
    expect(reset.status).toBe(200);
    expect(reset.body.data.reset).toBe(true);

    const relogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "student1", password: "Reset@2026" });
    expect(relogin.status).toBe(200);
  });

  it("admin toggles a single user's active state", async () => {
    await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .put(`/api/admin/users/${student.id}/toggle-active`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isActive).toBe(false);
  });

  it("bulk delete soft-deletes users and skips the current admin", async () => {
    const admin = await createAdmin();
    const student = await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .post("/api/admin/users/bulk/delete")
      .set("Authorization", `Bearer ${token}`)
      .send({ ids: [admin.id, student.id] });
    expect(res.status).toBe(200);
    expect(res.body.data.affected).toBe(1);

    const list = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${token}`);
    expect(list.body.data.items.find((u: any) => u.id === student.id)).toBeUndefined();
    expect(list.body.data.items.find((u: any) => u.id === admin.id)).toBeDefined();
  });

  it("list supports role filter and search", async () => {
    await createAdmin();
    await createStudent();
    await createStudent({ username: "tieu", email: "tieu@test.local" });
    const token = await loginAs("admin", "Admin@123");

    const onlyAdmins = await request(app)
      .get("/api/admin/users?role=admin")
      .set("Authorization", `Bearer ${token}`);
    expect(onlyAdmins.status).toBe(200);
    expect(onlyAdmins.body.data.items.every((u: any) => u.role === "admin")).toBe(true);

    const searched = await request(app)
      .get("/api/admin/users?search=tieu")
      .set("Authorization", `Bearer ${token}`);
    expect(searched.body.data.items.some((u: any) => u.username === "tieu")).toBe(true);
  });

  it("exports users as CSV", async () => {
    await createAdmin();
    await createStudent();
    const token = await loginAs("admin", "Admin@123");
    const res = await request(app)
      .get("/api/admin/users/export.csv")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.text).toMatch(/admin/);
  });
});
