import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

interface ErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) {
  // Zod validation
  if (err instanceof ZodError) {
    const body: ErrorBody = {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Dữ liệu không hợp lệ",
        details: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      },
    };
    return res.status(400).json(body);
  }

  // App-level errors with explicit status/code
  if (err instanceof AppError) {
    const body: ErrorBody = {
      ok: false,
      error: { code: err.code, message: err.message, details: err.details },
    };
    return res.status(err.status).json(body);
  }

  const anyErr = err as { code?: string; meta?: unknown; message?: string; name?: string };

  // Multer upload errors (e.g. file too large)
  if (anyErr?.name === "MulterError") {
    const tooLarge = anyErr.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      ok: false,
      error: {
        code: tooLarge ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
        message: tooLarge ? "File quá lớn" : "Upload không hợp lệ",
      },
    } satisfies ErrorBody);
  }

  // Prisma known errors
  if (anyErr?.code === "P2002") {
    return res.status(409).json({
      ok: false,
      error: { code: "CONFLICT", message: "Dữ liệu đã tồn tại", details: anyErr.meta },
    } satisfies ErrorBody);
  }
  if (anyErr?.code === "P2025") {
    return res.status(404).json({
      ok: false,
      error: { code: "NOT_FOUND", message: "Không tìm thấy dữ liệu" },
    } satisfies ErrorBody);
  }
  if (anyErr?.code === "P2003") {
    return res.status(409).json({
      ok: false,
      error: { code: "CONFLICT", message: "Dữ liệu đang được tham chiếu, không thể thực hiện" },
    } satisfies ErrorBody);
  }
  if (anyErr?.code === "P2000") {
    return res.status(400).json({
      ok: false,
      error: { code: "BAD_REQUEST", message: "Giá trị vượt quá độ dài cho phép" },
    } satisfies ErrorBody);
  }

  // Unexpected
  logger.error({ err, path: req.path, method: req.method }, "Unhandled error");
  return res.status(500).json({
    ok: false,
    error: { code: "INTERNAL_ERROR", message: "Lỗi máy chủ" },
  } satisfies ErrorBody);
}

export function notFoundHandler(req: Request, res: Response) {
  return res.status(404).json({
    ok: false,
    error: { code: "ROUTE_NOT_FOUND", message: `Không tìm thấy route ${req.method} ${req.path}` },
  } satisfies ErrorBody);
}
