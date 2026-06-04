import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { env } from "../config/env";

export const loginRateLimiter = rateLimit({
  windowMs: env.LOGIN_RATE_LIMIT_WINDOW_MS,
  max: env.LOGIN_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const username = (req.body?.username || "").toString().toLowerCase().slice(0, 50);
    const ip = ipKeyGenerator(req.ip ?? "0.0.0.0");
    return `${ip}:${username}`;
  },
  handler: (_req, res) => {
    res.status(429).json({
      ok: false,
      error: {
        code: "TOO_MANY_REQUESTS",
        message: "Quá nhiều lần thử đăng nhập, vui lòng thử lại sau ít phút",
      },
    });
  },
});

export const refreshRateLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      ok: false,
      error: { code: "TOO_MANY_REQUESTS", message: "Quá nhiều yêu cầu" },
    });
  },
});

// Limiter for sensitive authenticated actions (2FA, password change/reset, uploads).
// Keyed by authenticated user id when available, else IP, so one user can't brute-force.
export const sensitiveRateLimiter = rateLimit({
  windowMs: env.SENSITIVE_RATE_LIMIT_WINDOW_MS,
  max: env.SENSITIVE_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const userId = (req as { user?: { id?: number } }).user?.id;
    if (userId) return `u:${userId}`;
    return ipKeyGenerator(req.ip ?? "0.0.0.0");
  },
  handler: (_req, res) => {
    res.status(429).json({
      ok: false,
      error: {
        code: "TOO_MANY_REQUESTS",
        message: "Quá nhiều yêu cầu, vui lòng thử lại sau ít phút",
      },
    });
  },
});

export const globalRateLimiter = rateLimit({
  windowMs: 60_000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
