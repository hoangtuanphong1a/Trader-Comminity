import { Router } from "express";
import * as ctrl from "../controllers/settingsController";
import { publicCache } from "../middlewares/cache";

const router = Router();

/**
 * @openapi
 * /api/settings:
 *   get:
 *     tags: [Settings]
 *     summary: Lấy cài đặt công khai
 *     description: Trả về các cài đặt public (Zalo phone, site name, ...)
 *     responses:
 *       200:
 *         description: Object settings
 */
router.get("/", publicCache(60), ctrl.getPublic);

/**
 * @openapi
 * /api/settings/public:
 *   get:
 *     tags: [Settings]
 *     summary: Alias — Lấy cài đặt công khai
 *     responses:
 *       200:
 *         description: Object settings
 */
router.get("/public", publicCache(60), ctrl.getPublic);

/**
 * @openapi
 * /api/settings/zalo-qr.png:
 *   get:
 *     tags: [Settings]
 *     summary: QR code Zalo (PNG)
 *     description: Server-rendered QR code từ Zalo OA URL trong settings
 *     produces:
 *       - image/png
 *     responses:
 *       200:
 *         description: Ảnh PNG QR code
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get("/zalo-qr.png", ctrl.zaloQr);

export default router;
