import { Request, Response } from "express";
import prisma from "../utils/prisma";
import { env } from "../config/env";
import { success } from "../utils/response";

// Liveness — just confirms the process is up
export function live(_req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  return success(res, { status: "alive", env: env.NODE_ENV, uptime: process.uptime() });
}

// Readiness — checks DB connectivity. Used by load balancer / k8s.
export async function ready(_req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const checks: Record<string, { ok: boolean; latencyMs?: number; error?: string }> = {};
  let allOk = true;

  const t0 = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.db = { ok: true, latencyMs: Date.now() - t0 };
  } catch (err) {
    allOk = false;
    checks.db = {
      ok: false,
      latencyMs: Date.now() - t0,
      error: err instanceof Error ? err.message : "unknown",
    };
  }

  res.status(allOk ? 200 : 503).json({
    ok: allOk,
    data: {
      status: allOk ? "ready" : "not-ready",
      env: env.NODE_ENV,
      checks,
    },
  });
}
