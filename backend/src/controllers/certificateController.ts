import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/auth";
import * as certificateService from "../services/certificateService";
import { success } from "../utils/response";

export async function listMine(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const items = await certificateService.listUserCertificates(req.user!.id);
    return success(res, { items });
  } catch (err) {
    next(err);
  }
}

export async function verify(req: Request, res: Response, next: NextFunction) {
  try {
    const code = req.params.code;
    const cert = await certificateService.getCertificateByCode(code);
    if (!cert) return success(res, { valid: false });
    return success(res, {
      valid: true,
      certificate: {
        code: cert.code,
        issuedAt: cert.issuedAt,
        user: cert.user,
        course: cert.course,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadPdf(req: Request, res: Response, next: NextFunction) {
  try {
    const code = req.params.code.replace(/\.pdf$/, "");
    await certificateService.streamCertificatePdf(code, res);
  } catch (err) {
    next(err);
  }
}
