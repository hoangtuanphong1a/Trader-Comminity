import { Router } from "express";
import * as ctrl from "../controllers/certificateController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { codeParam } from "../validations/common";

const router = Router();

/**
 * @openapi
 * /api/certificates/mine:
 *   get:
 *     tags: [Certificates]
 *     summary: Chứng chỉ của tôi
 *     description: Lấy danh sách chứng chỉ đã nhận
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách certificates
 *       401:
 *         description: Chưa đăng nhập
 */
router.get("/mine", authenticate, ctrl.listMine);

/**
 * @openapi
 * /api/certificates/verify/{code}:
 *   get:
 *     tags: [Certificates]
 *     summary: Xác minh chứng chỉ (public)
 *     description: Kiểm tra tính hợp lệ của chứng chỉ qua mã code
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Mã xác minh chứng chỉ
 *     responses:
 *       200:
 *         description: Thông tin chứng chỉ hợp lệ
 *       404:
 *         description: Không tìm thấy chứng chỉ
 */
router.get("/verify/:code", validate(codeParam, "params"), ctrl.verify);

/**
 * @openapi
 * /api/certificates/{code}.pdf:
 *   get:
 *     tags: [Certificates]
 *     summary: Tải chứng chỉ PDF (public)
 *     description: Tải file PDF chứng chỉ qua mã code
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Mã chứng chỉ
 *     responses:
 *       200:
 *         description: File PDF
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Không tìm thấy chứng chỉ
 */
router.get("/:code.pdf", validate(codeParam, "params"), ctrl.downloadPdf);

export default router;
