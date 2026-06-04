import { Request, Response, NextFunction } from "express";
import * as dashboardService from "../services/dashboardService";
import { success } from "../utils/response";

export async function overview(_req: Request, res: Response, next: NextFunction) {
  try {
    return success(res, await dashboardService.getOverview());
  } catch (err) {
    next(err);
  }
}

export async function timeseries(req: Request, res: Response, next: NextFunction) {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 90);
    const data = await dashboardService.getTimeseries(days);
    return success(res, { days, ...data });
  } catch (err) {
    next(err);
  }
}

export async function topCourses(_req: Request, res: Response, next: NextFunction) {
  try {
    return success(res, await dashboardService.getTopCourses(5));
  } catch (err) {
    next(err);
  }
}
