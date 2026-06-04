export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Dữ liệu không hợp lệ", details?: unknown) {
    super(400, "BAD_REQUEST", message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Chưa đăng nhập", details?: unknown) {
    super(401, "UNAUTHORIZED", message, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Không có quyền truy cập", details?: unknown) {
    super(403, "FORBIDDEN", message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Không tìm thấy", details?: unknown) {
    super(404, "NOT_FOUND", message, details);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Dữ liệu đã tồn tại", details?: unknown) {
    super(409, "CONFLICT", message, details);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Quá nhiều yêu cầu, vui lòng thử lại sau", details?: unknown) {
    super(429, "TOO_MANY_REQUESTS", message, details);
  }
}

export class LockedError extends AppError {
  constructor(message = "Tài khoản đang bị khóa tạm thời", details?: unknown) {
    super(423, "LOCKED", message, details);
  }
}
