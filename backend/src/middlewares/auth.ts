import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../services/tokenService";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: "admin" | "user";
  };
}

function extractAccessToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = extractAccessToken(req);
  if (!token) return next(new UnauthorizedError("Vui lòng đăng nhập"));
  try {
    const decoded = verifyAccessToken(token);
    req.user = { id: decoded.sub, username: decoded.username, role: decoded.role };
    next();
  } catch (err) {
    next(err);
  }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = extractAccessToken(req);
  if (!token) return next();
  try {
    const decoded = verifyAccessToken(token);
    req.user = { id: decoded.sub, username: decoded.username, role: decoded.role };
  } catch {
    // Invalid token on optional auth = treat as anonymous
  }
  next();
}

export function requireAdmin(req: AuthRequest, _res: Response, next: NextFunction) {
  if (!req.user) return next(new UnauthorizedError("Vui lòng đăng nhập"));
  if (req.user.role !== "admin") return next(new ForbiddenError("Chỉ admin được truy cập"));
  next();
}
