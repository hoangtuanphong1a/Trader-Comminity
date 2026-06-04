import { Request, Response, NextFunction } from "express";

/**
 * Sets a `Cache-Control: public, max-age=<seconds>` header.
 * Use ONLY on endpoints whose response does not depend on the authenticated
 * user (shared/CDN-cacheable). Express already emits an ETag for JSON bodies,
 * so conditional requests (304) work out of the box.
 */
export function publicCache(seconds: number) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", `public, max-age=${seconds}`);
    next();
  };
}

/** Prevents any caching — for health checks and dynamic/private responses. */
export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "no-store");
  next();
}
