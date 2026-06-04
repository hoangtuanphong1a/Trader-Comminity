import { Router } from "express";
import * as ctrl from "../controllers/categoryController";
import { publicCache } from "../middlewares/cache";

const router = Router();

/**
 * @openapi
 * /api/categories:
 *   get:
 *     tags: [Categories]
 *     summary: Danh sách danh mục (public)
 *     description: Lấy tất cả categories kèm số lượng khóa học trong mỗi category
 *     responses:
 *       200:
 *         description: Danh sách categories
 */
router.get("/", publicCache(60), ctrl.listPublic);

export default router;
