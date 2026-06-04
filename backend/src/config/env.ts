import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 chars"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 chars"),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),

  CORS_ORIGINS: z.string().default("http://localhost:5173,http://localhost:5174"),

  COOKIE_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  COOKIE_DOMAIN: z.string().optional(),

  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
  LOGIN_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  SENSITIVE_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  SENSITIVE_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  LOGIN_LOCKOUT_THRESHOLD: z.coerce.number().int().positive().default(10),
  LOGIN_LOCKOUT_WINDOW_MIN: z.coerce.number().int().positive().default(60),
  LOGIN_LOCKOUT_DURATION_MIN: z.coerce.number().int().positive().default(30),

  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  SMTP_HOST: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  SMTP_PORT: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? Number(v) : undefined))
    .pipe(z.number().int().positive().optional()),
  SMTP_USER: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  SMTP_PASS: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  SMTP_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  SMTP_FROM: z.string().default("Trader Community <no-reply@trader-community.local>"),
  APP_URL: z.string().default("http://localhost:5173"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const isProd = env.NODE_ENV === "production";
