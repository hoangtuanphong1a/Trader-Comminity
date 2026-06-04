import { Request, Response, NextFunction } from "express";
import qrcode from "qrcode";
import { AuthRequest } from "../middlewares/auth";
import * as settingsService from "../services/settingsService";
import { success } from "../utils/response";

function toCamel(obj: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())] = v;
    out[k] = v; // also keep snake_case for flexibility
  }
  return out;
}

export async function getPublic(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getPublicSettings();
    return success(res, toCamel(data));
  } catch (err) {
    next(err);
  }
}

export async function zaloQr(req: Request, res: Response, next: NextFunction) {
  try {
    // `?data=` lets the admin Settings page render a LIVE preview from the value
    // being typed, before it is saved. Falls back to the persisted settings.
    const preview = typeof req.query.data === "string" ? req.query.data.trim().slice(0, 1024) : "";
    let target = preview;
    let cacheable = false;
    if (!target) {
      const s = await settingsService.getPublicSettings();
      target =
        s.zalo_oa_url ||
        (s.zalo_phone ? `https://zalo.me/${s.zalo_phone.replace(/\D/g, "")}` : "");
      cacheable = true;
    }
    if (!target) {
      res.status(404).type("text/plain").send("Chưa cấu hình Zalo");
      return;
    }
    res.setHeader("Content-Type", "image/png");
    // Don't cache live previews — they change as the admin types.
    res.setHeader("Cache-Control", cacheable ? "public, max-age=300" : "no-store");
    const buf = await qrcode.toBuffer(target, {
      type: "png",
      width: 400,
      margin: 1,
    });
    res.send(buf);
  } catch (err) {
    next(err);
  }
}

export async function getAdmin(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    return success(res, await settingsService.getAllSettings());
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const updated = await settingsService.updateSettings(
      req.body as Record<string, string>,
      {
        actorId: req.user!.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"]?.toString(),
      },
    );
    return success(res, updated, "Đã lưu cấu hình");
  } catch (err) {
    next(err);
  }
}
