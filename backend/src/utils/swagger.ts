import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Trader Community API",
      version: "1.1.0",
      description:
        "API cho website khóa học trading (Mốc 0 + 1). Mọi endpoint /api/* cũng có alias /api/v1/* (versioning tương thích ngược).",
    },
    servers: [{ url: "http://localhost:5000", description: "Development" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        ApiSuccess: {
          type: "object",
          properties: {
            ok: { type: "boolean", example: true },
            data: { type: "object" },
            message: { type: "string" },
          },
        },
        ApiError: {
          type: "object",
          properties: {
            ok: { type: "boolean", example: false },
            error: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                details: {},
              },
            },
          },
        },
        // Partial-update bodies shared by the PUT (alias) and PATCH operations.
        UserUpdate: {
          type: "object",
          properties: {
            fullName: { type: "string" },
            email: { type: "string", format: "email" },
            phone: { type: "string" },
            isActive: { type: "boolean", description: "Bật/tắt tài khoản (idempotent)" },
          },
        },
        CourseUpdate: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            thumbnail: { type: "string", format: "uri" },
            categoryId: { type: "integer", nullable: true },
            isActive: { type: "boolean", description: "Ẩn/hiện khóa học (idempotent)" },
          },
        },
        VideoUpdate: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            provider: { type: "string", enum: ["url", "youtube", "vimeo", "cloudflare"] },
            providerId: { type: "string" },
            videoUrl: { type: "string" },
            durationSec: { type: "integer" },
            sortOrder: { type: "integer" },
            isFreePreview: { type: "boolean" },
          },
        },
        CategoryUpdate: {
          type: "object",
          properties: {
            name: { type: "string" },
            sortOrder: { type: "integer" },
          },
        },
        EnrollmentUpdate: {
          type: "object",
          properties: {
            expiresAt: { type: "string", format: "date-time", nullable: true },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ["./src/routes/*.ts", "./src/index.ts"],
};

export default swaggerJsdoc(options);
