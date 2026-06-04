import { describe, it, expect, vi } from "vitest";
import { ZodError, z } from "zod";
import { errorHandler } from "../errorHandler";
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../utils/errors";

function buildRes() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  return { status, json, _build: { status, json } };
}

describe("errorHandler", () => {
  it("translates ZodError into 400 VALIDATION_ERROR", () => {
    const err = z.object({ name: z.string() }).safeParse({}).error as ZodError;
    const res = buildRes();
    errorHandler(err, { path: "/x", method: "POST" } as any, res as any, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(Array.isArray(body.error.details)).toBe(true);
  });

  it("uses AppError status/code/message", () => {
    const res = buildRes();
    errorHandler(
      new BadRequestError("oops", { field: "x" }),
      {} as any,
      res as any,
      () => {},
    );
    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("BAD_REQUEST");
    expect(body.error.message).toBe("oops");
    expect(body.error.details).toEqual({ field: "x" });
  });

  it("maps Prisma P2002 to 409 CONFLICT", () => {
    const res = buildRes();
    errorHandler({ code: "P2002", meta: { target: ["username"] } }, {} as any, res as any, () => {});
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].error.code).toBe("CONFLICT");
  });

  it("maps Prisma P2025 to 404", () => {
    const res = buildRes();
    errorHandler({ code: "P2025" }, {} as any, res as any, () => {});
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("hides unknown error as 500", () => {
    const res = buildRes();
    errorHandler(new Error("boom"), { path: "/", method: "GET" } as any, res as any, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INTERNAL_ERROR");
    // Should not leak the original message
    expect(body.error.message).not.toBe("boom");
  });

  it("respects custom AppError subclasses", () => {
    const res = buildRes();
    errorHandler(new ConflictError("dup"), {} as any, res as any, () => {});
    expect(res.status).toHaveBeenCalledWith(409);
    const res2 = buildRes();
    errorHandler(new NotFoundError(), {} as any, res2 as any, () => {});
    expect(res2.status).toHaveBeenCalledWith(404);
    const res3 = buildRes();
    errorHandler(new AppError(418, "TEAPOT", "I'm a teapot"), {} as any, res3 as any, () => {});
    expect(res3.status).toHaveBeenCalledWith(418);
  });
});
