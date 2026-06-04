import { Response } from "express";

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  message?: string;
}

export interface ApiError {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function success<T>(res: Response, data: T, message?: string, statusCode = 200) {
  const body: ApiSuccess<T> = { ok: true, data };
  if (message) body.message = message;
  return res.status(statusCode).json(body);
}

export function created<T>(res: Response, data: T, message = "Tạo thành công") {
  return success(res, data, message, 201);
}
