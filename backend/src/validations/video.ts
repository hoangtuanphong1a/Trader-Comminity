import { z } from "zod";

export const progressSchema = z.object({
  lastPosition: z.coerce.number().int().min(0).max(1_000_000),
  watchSeconds: z.coerce.number().int().min(0).max(86_400).default(0),
  completed: z.boolean().default(false),
});

export const listCoursesQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(12),
  search: z.string().trim().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});
