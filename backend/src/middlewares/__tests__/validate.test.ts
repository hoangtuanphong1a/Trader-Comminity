import { describe, it, expect, vi } from "vitest";
import { z, ZodError } from "zod";
import { validate } from "../validate";

describe("validate middleware", () => {
  const schema = z.object({
    name: z.string().min(1),
    age: z.coerce.number().int().positive(),
  });

  it("passes parsed body forward and calls next()", () => {
    const req = { body: { name: "Alice", age: "30" } } as any;
    const next = vi.fn();
    validate(schema)(req, {} as any, next);
    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith();
    // Coerced
    expect(req.body.age).toBe(30);
  });

  it("forwards a ZodError to next() on invalid input", () => {
    const req = { body: { name: "", age: -1 } } as any;
    const next = vi.fn();
    validate(schema)(req, {} as any, next);
    expect(next).toHaveBeenCalledOnce();
    const arg = next.mock.calls[0][0];
    expect(arg).toBeInstanceOf(ZodError);
  });

  it("validates query when source = 'query'", () => {
    const req = { query: { age: "5" } } as any;
    const next = vi.fn();
    validate(z.object({ age: z.coerce.number() }), "query")(req, {} as any, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.query.age).toBe(5);
  });
});
