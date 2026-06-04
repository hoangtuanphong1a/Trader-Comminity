import { Request, Response, NextFunction } from "express";
import * as authService from "../services/authService";
import { success } from "../utils/response";
import { AuthRequest } from "../middlewares/auth";
import {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  setRefreshCookie,
} from "../middlewares/cookies";
import { UnauthorizedError, BadRequestError } from "../utils/errors";

function clientCtx(req: Request) {
  return {
    ip: req.ip,
    userAgent: req.headers["user-agent"]?.toString(),
  };
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { username, password, twoFactorCode } = req.body as {
      username: string;
      password: string;
      twoFactorCode?: string;
    };
    const result = await authService.login({
      username,
      password,
      twoFactorCode,
      ...clientCtx(req),
    });
    setRefreshCookie(res, result.refreshToken);
    return success(res, {
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const bodyToken = (req.body as { refreshToken?: string } | undefined)?.refreshToken;
    const raw = cookieToken || bodyToken;
    if (!raw) throw new UnauthorizedError("Thiếu refresh token");
    const result = await authService.refresh(raw, clientCtx(req));
    setRefreshCookie(res, result.refreshToken);
    return success(res, { accessToken: result.accessToken });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE_NAME];
    await authService.logout(raw, req.user?.id, clientCtx(req));
    clearRefreshCookie(res);
    return success(res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await authService.getMe(req.user!.id);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { fullName, phone, email, avatarUrl } = req.body as {
      fullName?: string;
      phone?: string;
      email?: string;
      avatarUrl?: string;
    };
    const user = await authService.updateProfile(
      req.user!.id,
      { fullName, phone, email, avatarUrl },
      clientCtx(req),
    );
    return success(res, user, "Đã cập nhật hồ sơ");
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
    if (!file) throw new BadRequestError("Thiếu file");
    const user = await authService.setAvatar(req.user!.id, file, clientCtx(req));
    return success(res, user, "Đã cập nhật ảnh đại diện");
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    await authService.changePassword(
      req.user!.id,
      currentPassword,
      newPassword,
      clientCtx(req),
    );
    clearRefreshCookie(res);
    return success(res, { passwordChanged: true }, "Đổi mật khẩu thành công, vui lòng đăng nhập lại");
  } catch (err) {
    next(err);
  }
}

export async function setupTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const setup = await authService.setupTwoFactor(req.user!.id);
    return success(res, { qrDataUrl: setup.qrDataUrl, otpauthUrl: setup.otpauthUrl });
  } catch (err) {
    next(err);
  }
}

export async function activateTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { code } = req.body as { code: string };
    await authService.activateTwoFactor(req.user!.id, code, clientCtx(req));
    return success(res, { twoFactorEnabled: true });
  } catch (err) {
    next(err);
  }
}

export async function disableTwoFactor(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await authService.disableTwoFactor(req.user!.id, clientCtx(req));
    return success(res, { twoFactorEnabled: false });
  } catch (err) {
    next(err);
  }
}
