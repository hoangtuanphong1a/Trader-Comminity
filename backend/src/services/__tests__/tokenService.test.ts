import { describe, it, expect } from "vitest";
import {
  signAccessToken,
  verifyAccessToken,
  refreshTokenTtlMs,
} from "../tokenService";
import { UnauthorizedError } from "../../utils/errors";

describe("tokenService access tokens", () => {
  it("signs and verifies a valid access token", () => {
    const token = signAccessToken({ sub: 1, username: "admin", role: "admin" });
    expect(token.split(".")).toHaveLength(3);
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe(1);
    expect(decoded.username).toBe("admin");
    expect(decoded.role).toBe("admin");
  });

  it("throws UnauthorizedError on garbage token", () => {
    expect(() => verifyAccessToken("not-a-jwt")).toThrowError(UnauthorizedError);
  });

  it("throws on token signed with a different secret", () => {
    // Manually craft a token by signing with wrong secret via jsonwebtoken.
    // Easiest: tamper the token signature.
    const token = signAccessToken({ sub: 1, username: "x", role: "user" });
    const parts = token.split(".");
    parts[2] = "invalidsignature";
    expect(() => verifyAccessToken(parts.join("."))).toThrowError(UnauthorizedError);
  });

  it("refresh TTL is 7 days by default", () => {
    expect(refreshTokenTtlMs).toBe(7 * 24 * 60 * 60 * 1000);
  });
});
