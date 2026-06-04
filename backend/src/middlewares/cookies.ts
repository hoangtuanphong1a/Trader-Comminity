import { Response } from "express";
import { env } from "../config/env";
import { refreshTokenTtlMs } from "../services/tokenService";

export const REFRESH_COOKIE_NAME = "tc_refresh";

export function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? "strict" : "lax",
    path: "/api/auth",
    maxAge: refreshTokenTtlMs,
    domain: env.COOKIE_DOMAIN || undefined,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    path: "/api/auth",
    domain: env.COOKIE_DOMAIN || undefined,
  });
}
