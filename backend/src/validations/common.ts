import { z } from "zod";

// Shared path-param validators. Applied via `validate(schema, "params")`.

export const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const courseIdParam = z.object({
  courseId: z.coerce.number().int().positive(),
});

// Certificate codes look like "TC-25-A1B2C3D4E5F6"; keep it a bounded, safe string.
export const codeParam = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[A-Za-z0-9-]+$/, "Mã không hợp lệ"),
});