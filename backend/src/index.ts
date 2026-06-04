import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";

import { env, corsOrigins, isProd } from "./config/env";
import { logger } from "./utils/logger";
import { initSentry } from "./utils/sentry";
import swaggerSpec from "./utils/swagger";
import { requestId } from "./middlewares/requestId";
import { globalRateLimiter } from "./middlewares/rateLimit";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

import * as health from "./controllers/healthController";
import authRoutes from "./routes/authRoutes";
import courseRoutes from "./routes/courseRoutes";
import videoRoutes from "./routes/videoRoutes";
import adminRoutes from "./routes/adminRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import settingsRoutes from "./routes/settingsRoutes";
import certificateRoutes from "./routes/certificateRoutes";

const app = express();

// Optional Sentry — gated by SENTRY_DSN env. No-op when not set.
void initSentry();

app.set("trust proxy", 1);

app.use(requestId);
const httpLogger = pinoHttp({
  logger,
  customProps: (req) => ({ reqId: (req as express.Request).id }),
  serializers: {
    req(req) {
      return { method: req.method, url: req.url };
    },
    res(res) {
      return { statusCode: res.statusCode };
    },
  },
});
app.use(httpLogger as unknown as express.RequestHandler);

// Tightened CSP in prod. In dev we keep CSP off so Vite HMR works.
app.use(
  helmet({
    contentSecurityPolicy: isProd
      ? {
          directives: {
            "default-src": ["'self'"],
            "script-src": ["'self'"],
            "style-src": ["'self'", "'unsafe-inline'"],
            "img-src": ["'self'", "data:", "https:"],
            "media-src": ["'self'", "https:"],
            "connect-src": ["'self'"],
            "frame-src": ["https://www.youtube.com", "https://player.vimeo.com"],
            "object-src": ["'none'"],
            "base-uri": ["'self'"],
            "form-action": ["'self'"],
            "frame-ancestors": ["'self'"],
            "upgrade-insecure-requests": [],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
  }) as unknown as express.RequestHandler,
);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (corsOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(compression() as unknown as express.RequestHandler);
app.use(express.json({ limit: "1mb" }) as unknown as express.RequestHandler);
app.use(cookieParser() as unknown as express.RequestHandler);
app.use(globalRateLimiter);

// Static serve uploaded files
app.use(
  "/uploads",
  express.static("uploads", {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }) as unknown as express.RequestHandler,
);

// Swagger docs
app.use(
  "/api-docs",
  swaggerUi.serve as unknown as express.RequestHandler[],
  swaggerUi.setup(swaggerSpec, { explorer: true }) as unknown as express.RequestHandler,
);
app.get("/api-docs.json", (_req, res) => res.json(swaggerSpec));

// Root — friendly landing instead of 404 so hitting the base URL is informative
/**
 * @openapi
 * /:
 *   get:
 *     tags: [System]
 *     summary: Thông tin API & liên kết nhanh
 *     security: []
 *     responses:
 *       200:
 *         description: Tên API, môi trường, link docs & health
 */
app.get("/", (_req, res) =>
  res.json({
    ok: true,
    data: {
      name: "Trader Community API",
      env: env.NODE_ENV,
      docs: "/api-docs",
      health: "/api/health",
    },
  }),
);

// Health
/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [System]
 *     summary: Liveness — xác nhận tiến trình đang chạy
 *     security: []
 *     responses:
 *       200:
 *         description: status alive + uptime
 */
app.get("/api/health", health.live);

/**
 * @openapi
 * /api/health/live:
 *   get:
 *     tags: [System]
 *     summary: Liveness probe
 *     security: []
 *     responses:
 *       200:
 *         description: status alive + uptime
 */
app.get("/api/health/live", health.live);

/**
 * @openapi
 * /api/health/ready:
 *   get:
 *     tags: [System]
 *     summary: Readiness — kiểm tra kết nối DB
 *     description: Trả 200 khi DB sẵn sàng, 503 khi không kết nối được (dùng cho load balancer / k8s)
 *     security: []
 *     responses:
 *       200:
 *         description: status ready + chi tiết checks
 *       503:
 *         description: status not-ready (DB lỗi)
 */
app.get("/api/health/ready", health.ready);

// Feature routers — mounted under /api and additively aliased under /api/v1.
// Existing clients keep using /api/*; /api/v1/* is the forward-compatible surface.
const featureRouters: Array<[string, express.Router]> = [
  ["auth", authRoutes],
  ["courses", courseRoutes],
  ["videos", videoRoutes],
  ["categories", categoryRoutes],
  ["settings", settingsRoutes],
  ["certificates", certificateRoutes],
  ["admin", adminRoutes],
];
for (const prefix of ["/api", "/api/v1"]) {
  for (const [segment, router] of featureRouters) {
    app.use(`${prefix}/${segment}`, router);
  }
}

// 404 + error handler (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Production guard: refuse to start if cookies are not secure when behind HTTPS
if (isProd && !env.COOKIE_SECURE) {
  logger.warn(
    "COOKIE_SECURE is false in production — refresh tokens will not have the Secure flag. Set COOKIE_SECURE=true when serving over HTTPS.",
  );
}

const server = app.listen(env.PORT, () => {
  logger.info(`Backend running on http://localhost:${env.PORT}`);
  logger.info(`Swagger docs: http://localhost:${env.PORT}/api-docs`);
});

// Graceful shutdown
for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, () => {
    logger.info({ sig }, "Shutting down");
    server.close(() => process.exit(0));
    // hard exit after 10s
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}

export default app;
