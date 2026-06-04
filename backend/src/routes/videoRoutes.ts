import { Router } from "express";
import * as ctrl from "../controllers/videoController";
import { authenticate, optionalAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { progressSchema } from "../validations/video";
import { idParam } from "../validations/common";

const router = Router();

/**
 * @openapi
 * /api/videos/{id}:
 *   get:
 *     tags: [Videos]
 *     summary: Xem video
 *     description: Lấy thông tin video. Free-preview videos có thể xem không cần login.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Thông tin video (bao gồm URL source nếu có quyền)
 *       403:
 *         description: Không có quyền xem video này
 *       404:
 *         description: Không tìm thấy video
 */
router.get("/:id", validate(idParam, "params"), optionalAuth, ctrl.getVideo);

/**
 * @openapi
 * /api/videos/{id}/progress:
 *   post:
 *     tags: [Videos]
 *     summary: Báo cáo tiến độ xem video
 *     description: Lưu vị trí xem cuối, số giây đã xem, và đánh dấu hoàn thành
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [lastPosition]
 *             properties:
 *               lastPosition:
 *                 type: integer
 *                 description: Vị trí xem cuối (giây)
 *                 example: 120
 *               watchSeconds:
 *                 type: integer
 *                 description: Tổng số giây đã xem
 *                 example: 120
 *               completed:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       200:
 *         description: Cập nhật tiến độ thành công
 *       401:
 *         description: Chưa đăng nhập
 */
router.post(
  "/:id/progress",
  validate(idParam, "params"),
  authenticate,
  validate(progressSchema),
  ctrl.reportProgress,
);

export default router;
