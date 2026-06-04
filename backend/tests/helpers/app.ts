import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "../../src/config/env";
import { requestId } from "../../src/middlewares/requestId";
import { errorHandler, notFoundHandler } from "../../src/middlewares/errorHandler";

import authRoutes from "../../src/routes/authRoutes";
import courseRoutes from "../../src/routes/courseRoutes";
import videoRoutes from "../../src/routes/videoRoutes";
import categoryRoutes from "../../src/routes/categoryRoutes";
import settingsRoutes from "../../src/routes/settingsRoutes";
import certificateRoutes from "../../src/routes/certificateRoutes";
import adminRoutes from "../../src/routes/adminRoutes";

/**
 * Same wiring as src/index.ts but without the listener, helmet/logger/rate-limit.
 * Integration tests should exercise real routes + middlewares (auth, validate,
 * error handler) without hitting global rate limits.
 */
export function createTestApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(requestId);
  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }) as unknown as express.RequestHandler);
  app.use(cookieParser() as unknown as express.RequestHandler);

  app.get("/api/health", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, data: { status: "ok", env: env.NODE_ENV } });
  });

  // Mirror src/index.ts: mount under /api and alias under /api/v1.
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

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
