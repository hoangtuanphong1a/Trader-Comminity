import { Response, NextFunction } from "express";
import * as videoService from "../services/videoService";
import { success } from "../utils/response";
import { AuthRequest } from "../middlewares/auth";

export async function getVideo(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const video = await videoService.getVideoForUser(id, req.user?.id);
    return success(res, video);
  } catch (err) {
    next(err);
  }
}

export async function reportProgress(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const { lastPosition, watchSeconds, completed } = req.body as {
      lastPosition: number;
      watchSeconds: number;
      completed: boolean;
    };
    await videoService.markProgress(id, req.user!.id, lastPosition, watchSeconds, completed);
    return success(res, { saved: true });
  } catch (err) {
    next(err);
  }
}
