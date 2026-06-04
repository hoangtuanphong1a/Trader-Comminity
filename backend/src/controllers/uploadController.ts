import { Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/auth";
import * as uploadService from "../services/uploadService";
import { success, created } from "../utils/response";
import { BadRequestError } from "../utils/errors";

export async function uploadThumbnail(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
    if (!file) throw new BadRequestError("Thiếu file");
    const result = await uploadService.saveThumbnail(file);
    return created(res, result);
  } catch (err) {
    next(err);
  }
}

export async function uploadVideo(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    // videoUpload (diskStorage) has already streamed the file to uploads/videos.
    const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
    if (!file) throw new BadRequestError("Thiếu file");
    return created(res, {
      url: `/uploads/videos/${file.filename}`,
      bytes: file.size,
      mimetype: file.mimetype,
      originalName: file.originalname,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadDocument(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    // documentUpload (diskStorage) has already streamed the file to uploads/documents.
    const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
    if (!file) throw new BadRequestError("Thiếu file");
    return created(res, {
      url: `/uploads/documents/${file.filename}`,
      bytes: file.size,
      mimetype: file.mimetype,
      originalName: file.originalname,
    });
  } catch (err) {
    next(err);
  }
}

export async function noop(_req: AuthRequest, res: Response) {
  return success(res, { ok: true });
}
