import { z } from "zod";
import { passwordSchema } from "../services/passwordService";

export const paginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().trim().optional(),
});

export const listUsersQuery = paginationQuery.extend({
  role: z.enum(["admin", "user"]).optional(),
  isActive: z
    .union([z.literal("true"), z.literal("false")])
    .transform((v) => v === "true")
    .optional(),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(1, "Họ tên không được để trống").max(100),
  username: z
    .string()
    .trim()
    .min(3, "Username tối thiểu 3 ký tự")
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username chỉ chứa chữ, số, dấu chấm, gạch ngang, gạch dưới"),
  password: passwordSchema,
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Email không hợp lệ").max(100).optional().or(z.literal("")),
  role: z.enum(["admin", "user"]).default("user"),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Email không hợp lệ").max(100).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export const createCourseSchema = z.object({
  title: z.string().trim().min(1, "Tên khóa học không được để trống").max(200),
  description: z.string().trim().max(5000).optional(),
  thumbnail: z.string().trim().url("URL ảnh không hợp lệ").max(500).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateCourseSchema = createCourseSchema
  .partial()
  .extend({ isActive: z.boolean().optional() });

const providerEnum = z.enum(["url", "youtube", "vimeo", "cloudflare"]);
export const lessonContentType = z.enum(["video", "pdf", "word", "markdown", "text"]);

const lessonBase = z.object({
  title: z.string().trim().min(1, "Tên bài học không được để trống").max(200),
  description: z.string().trim().max(5000).optional(),
  provider: providerEnum.optional(),
  providerId: z.string().trim().max(255).optional(),
  contentType: lessonContentType.optional(),
  videoUrl: z.string().trim().max(500).optional().or(z.literal("")),
  contentText: z.string().max(100000).optional().or(z.literal("")),
  durationSec: z.coerce.number().int().min(0).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isFreePreview: z.coerce.boolean().optional(),
});

// video/pdf/word need a URL or uploaded file; markdown/text need written content.
function refineLesson(
  val: { contentType?: string; videoUrl?: string; contentText?: string },
  ctx: z.RefinementCtx,
) {
  const t = val.contentType ?? "video";
  if (["video", "pdf", "word"].includes(t)) {
    if (!val.videoUrl || !val.videoUrl.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["videoUrl"],
        message: "Cần URL hoặc tệp cho loại nội dung này",
      });
    }
  } else if (!val.contentText || !val.contentText.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["contentText"],
      message: "Cần nhập nội dung văn bản",
    });
  }
}

export const createVideoSchema = lessonBase
  .extend({ contentType: lessonContentType.default("video") })
  .superRefine(refineLesson);

export const updateVideoSchema = lessonBase.partial();

export const reorderVideosSchema = z.object({
  videos: z
    .array(
      z.object({
        id: z.coerce.number().int().positive(),
        sortOrder: z.coerce.number().int().min(0),
      }),
    )
    .min(1),
});

export const enrollmentCreateSchema = z.object({
  userId: z.coerce.number().int().positive(),
  courseId: z.coerce.number().int().positive(),
  expiresAt: z
    .union([z.string().datetime({ offset: true }), z.string().date(), z.null()])
    .optional(),
});

export const enrollmentUpdateSchema = z.object({
  expiresAt: z
    .union([z.string().datetime({ offset: true }), z.string().date(), z.null()])
    .optional()
    .default(null),
});

export const enrollmentListQuery = paginationQuery.extend({
  courseId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
});

export const bulkIdsSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(500),
});

export const bulkToggleSchema = bulkIdsSchema.extend({
  active: z.boolean(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Tên category bắt buộc").max(80),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const settingsUpdateSchema = z.object({
  zalo_phone: z.string().trim().max(20).optional(),
  zalo_oa_url: z.string().trim().max(500).optional().or(z.literal("")),
  site_name: z.string().trim().max(100).optional(),
  site_tagline: z.string().trim().max(200).optional().or(z.literal("")),
  support_email: z.string().trim().email().max(100).optional().or(z.literal("")),
  certificate_signer: z.string().trim().max(100).optional().or(z.literal("")),
});
