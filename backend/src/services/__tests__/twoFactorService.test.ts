import { describe, it, expect } from "vitest";
import speakeasy from "speakeasy";
import {
  generateTwoFactorSetup,
  verifyTwoFactorCode,
} from "../twoFactorService";

describe("twoFactorService", () => {
  it("generateTwoFactorSetup returns a base32 secret and QR data URL", async () => {
    const setup = await generateTwoFactorSetup("alice");
    expect(setup.secret).toMatch(/^[A-Z2-7]+$/); // base32 alphabet
    expect(setup.secret.length).toBeGreaterThan(20);
    expect(setup.otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect(setup.qrDataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it("verifyTwoFactorCode accepts a code generated from the same secret", async () => {
    const { secret } = await generateTwoFactorSetup("alice");
    const code = speakeasy.totp({ secret, encoding: "base32" });
    expect(verifyTwoFactorCode(secret, code)).toBe(true);
  });

  it("verifyTwoFactorCode rejects a wrong code", async () => {
    const { secret } = await generateTwoFactorSetup("alice");
    expect(verifyTwoFactorCode(secret, "000000")).toBe(false);
  });
});
