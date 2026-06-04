import { describe, it, expect } from "vitest";
import {
  passwordSchema,
  hashPassword,
  comparePassword,
} from "../passwordService";

describe("passwordService", () => {
  describe("passwordSchema", () => {
    it("rejects passwords shorter than 8", () => {
      const r = passwordSchema.safeParse("abc1");
      expect(r.success).toBe(false);
    });

    it("rejects passwords without digits", () => {
      const r = passwordSchema.safeParse("abcdefgh");
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues.some((i) => /chữ số/.test(i.message))).toBe(true);
      }
    });

    it("rejects passwords without letters", () => {
      const r = passwordSchema.safeParse("12345678");
      expect(r.success).toBe(false);
    });

    it("rejects passwords longer than 72 chars", () => {
      const r = passwordSchema.safeParse("a1".repeat(40));
      expect(r.success).toBe(false);
    });

    it("accepts valid passwords", () => {
      const r = passwordSchema.safeParse("Secret123");
      expect(r.success).toBe(true);
    });
  });

  describe("hashPassword + comparePassword", () => {
    it("hashes and verifies correctly", async () => {
      const hash = await hashPassword("Secret123");
      expect(hash).not.toBe("Secret123");
      expect(hash.length).toBeGreaterThan(40);
      expect(await comparePassword("Secret123", hash)).toBe(true);
      expect(await comparePassword("Wrong", hash)).toBe(false);
    });

    it("produces different hashes for same password (salt)", async () => {
      const h1 = await hashPassword("Secret123");
      const h2 = await hashPassword("Secret123");
      expect(h1).not.toBe(h2);
    });
  });
});
