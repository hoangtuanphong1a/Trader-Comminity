import { logger } from "./logger";

/**
 * Lightweight Sentry wrapper. Loads @sentry/node lazily so the dependency is
 * optional — set SENTRY_DSN in env to enable. If the SDK is missing or the DSN
 * is empty, the app keeps running with no-op stubs.
 */
interface SentryLike {
  init: (opts: Record<string, unknown>) => void;
  captureException: (err: unknown, ctx?: Record<string, unknown>) => void;
}

let initialized = false;
let sentry: SentryLike | null = null;

export async function initSentry(): Promise<void> {
  if (initialized) return;
  initialized = true;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    logger.info("Sentry disabled (SENTRY_DSN not set)");
    return;
  }
  try {
    // Dynamic import keeps @sentry/node optional
    // @ts-expect-error optional peer
    const mod = await import("@sentry/node");
    sentry = mod as unknown as SentryLike;
    sentry.init({
      dsn,
      environment: process.env.NODE_ENV,
      tracesSampleRate: Number(process.env.SENTRY_TRACES_RATE ?? 0.1),
      release: process.env.APP_VERSION,
    });
    logger.info("Sentry initialized");
  } catch (err) {
    sentry = null;
    logger.warn({ err }, "@sentry/node not installed — Sentry disabled");
  }
}

export function captureException(err: unknown, context?: Record<string, unknown>) {
  if (!sentry) return;
  try {
    sentry.captureException(err, { extra: context });
  } catch {
    // never let telemetry break the request flow
  }
}
