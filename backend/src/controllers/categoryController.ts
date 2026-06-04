import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/auth";
import * as categoryService from "../services/categoryService";
import { success, created } from "../utils/response";

function ctx(req: AuthRequest) {
  return {
    actorId: req.user!.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"]?.toString(),
  };
}

export async function listPublic(_req: Request, res: Response, next: NextFunction) {
  try {
    return success(res, await categoryService.listCategories({ withCounts: true }));
  } catch (err) {
    next(err);
  }
}

export async function listAdmin(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    return success(res, await categoryService.listCategories({ withCounts: true }));
  } catch (err) {
    next(err);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const cat = await categoryService.createCategory(
      req.body as { name: string; sortOrder?: number },
      ctx(req),
    );
    return created(res, cat);
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const cat = await categoryService.updateCategory(
      Number(req.params.id),
      req.body as { name?: string; sortOrder?: number },
      ctx(req),
    );
    return success(res, cat);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await categoryService.deleteCategory(Number(req.params.id), ctx(req));
    return success(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}
