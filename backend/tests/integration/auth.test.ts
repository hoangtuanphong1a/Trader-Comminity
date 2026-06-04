import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import speakeasy from "speakeasy";
import { createTestApp } from "../helpers/app";
import { createAdmin, createStudent, disconnect, resetDb, login } from "../helpers/db";
import prisma from "../../src/utils/prisma";

/** Read the stored 2FA secret and produce a currently-valid TOTP code. */
async function totpFor(username: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { username } });
  return speakeasy.totp({ secret: user.twoFactorSecret!, encoding: "base32" });
}

const app = createTestApp();

describe("auth routes", () => {
  beforeAll(async () => {
    await resetDb();
  });
  beforeEach(async () => {
    await resetDb();
    await createAdmin();
  });
  afterAll(async () => {
    await disconnect();
  });

  it("logs in with correct credentials and sets refresh cookie", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.username).toBe("admin");
    expect(res.body.data.user.role).toBe("admin");
    const setCookie = res.headers["set-cookie"];
    expect(setCookie).toBeDefined();
    expect(setCookie[0]).toMatch(/tc_refresh=/);
    expect(setCookie[0]).toMatch(/HttpOnly/);
  });

  it("rejects wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "WrongPass" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects missing fields with VALIDATION_ERROR", async () => {
    const res = await request(app).post("/api/auth/login").send({ username: "x" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("locks account after threshold of wrong attempts", async () => {
    // Default LOGIN_LOCKOUT_THRESHOLD = 10 → bypass rate-limit in createTestApp
    for (let i = 0; i < 10; i += 1) {
      await request(app)
        .post("/api/auth/login")
        .send({ username: "admin", password: "wrong" });
    }
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(res.status).toBe(423);
    expect(res.body.error.code).toBe("LOCKED");
  });

  it("refreshes access token and rotates the refresh cookie", async () => {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(login.status).toBe(200);
    const refresh = await agent.post("/api/auth/refresh");
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.accessToken).toBeTruthy();
    expect(refresh.headers["set-cookie"][0]).toMatch(/tc_refresh=/);
  });

  it("detects refresh-token reuse and revokes all sessions", async () => {
    const agent1 = request.agent(app);
    const loginRes = await agent1
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });

    // Grab the first refresh cookie
    const cookies = loginRes.headers["set-cookie"];
    const refreshCookie = cookies.find((c: string) => c.startsWith("tc_refresh="))!;
    const cookieValue = refreshCookie.split(";")[0]; // "tc_refresh=...."

    // First use rotates successfully
    const first = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookieValue);
    expect(first.status).toBe(200);

    // Reuse should be rejected
    const reused = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookieValue);
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe("UNAUTHORIZED");
  });

  it("blocks login for soft-deleted user", async () => {
    await createStudent();
    // Soft-delete: simulate via prisma directly
    const { default: prisma } = await import("../../src/utils/prisma");
    await prisma.user.update({
      where: { username: "student1" },
      data: { deletedAt: new Date() },
    });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "student1", password: "Student2026" });
    expect(res.status).toBe(401);
  });

  it("blocks login for inactive user", async () => {
    await createStudent();
    const { default: prisma } = await import("../../src/utils/prisma");
    await prisma.user.update({
      where: { username: "student1" },
      data: { isActive: false },
    });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "student1", password: "Student2026" });
    expect(res.status).toBe(403);
  });

  it("returns current user via /me", async () => {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    const me = await agent
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.username).toBe("admin");
    expect(me.body.data.role).toBe("admin");
  });

  it("rejects /me without token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  // ─────────────────── Logout ───────────────────

  it("logout clears the refresh cookie and refresh stops working", async () => {
    const agent = request.agent(app);
    const loginRes = await agent
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    const token = loginRes.body.data.accessToken;

    const out = await agent
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(out.status).toBe(200);
    expect(out.body.data.loggedOut).toBe(true);

    // Cookie jar still holds the (now revoked) token → refresh must fail
    const refresh = await agent.post("/api/auth/refresh");
    expect(refresh.status).toBe(401);
  });

  // ─────────────────── Change password ───────────────────

  it("changes password with the correct current password", async () => {
    const token = await login(app, "admin", "Admin@123");
    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "Admin@123", newPassword: "Brand@New2026" });
    expect(res.status).toBe(200);
    expect(res.body.data.passwordChanged).toBe(true);

    // Old password no longer works, new one does
    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Brand@New2026" });
    expect(newLogin.status).toBe(200);
  });

  it("rejects change-password when current password is wrong", async () => {
    const token = await login(app, "admin", "Admin@123");
    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "NotMyPass1", newPassword: "Brand@New2026" });
    expect(res.status).toBe(401);
  });

  it("rejects change-password with a weak new password (validation)", async () => {
    const token = await login(app, "admin", "Admin@123");
    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "Admin@123", newPassword: "weak" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // ─────────────────── Two-factor (2FA) ───────────────────

  it("full 2FA flow: setup → activate → login requires code → disable", async () => {
    const token = await login(app, "admin", "Admin@123");

    // setup returns an otpauth URL + QR, and stores a secret
    const setup = await request(app)
      .post("/api/auth/2fa/setup")
      .set("Authorization", `Bearer ${token}`);
    expect(setup.status).toBe(200);
    expect(setup.body.data.otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect(setup.body.data.qrDataUrl).toMatch(/^data:image\/png;base64,/);

    // wrong activation code → 400
    const badActivate = await request(app)
      .post("/api/auth/2fa/activate")
      .set("Authorization", `Bearer ${token}`)
      .send({ code: "000000" });
    expect(badActivate.status).toBe(400);

    // correct activation code → enabled
    const activate = await request(app)
      .post("/api/auth/2fa/activate")
      .set("Authorization", `Bearer ${token}`)
      .send({ code: await totpFor("admin") });
    expect(activate.status).toBe(200);
    expect(activate.body.data.twoFactorEnabled).toBe(true);

    // login without code is blocked
    const noCode = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(noCode.status).toBe(401);
    expect(noCode.body.error.code).toBe("TWO_FACTOR_REQUIRED");

    // login with valid code succeeds
    const withCode = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123", twoFactorCode: await totpFor("admin") });
    expect(withCode.status).toBe(200);

    // disable 2FA, then login without a code works again
    const disable = await request(app)
      .post("/api/auth/2fa/disable")
      .set("Authorization", `Bearer ${withCode.body.data.accessToken}`);
    expect(disable.status).toBe(200);
    expect(disable.body.data.twoFactorEnabled).toBe(false);

    const plainLogin = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(plainLogin.status).toBe(200);
  });
});
