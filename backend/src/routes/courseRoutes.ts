import { Router } from "express";
import * as ctrl from "../controllers/courseController";
import { authenticate, optionalAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { listCoursesQuery } from "../validations/video";
import { idParam } from "../validations/common";
import { publicCache } from "../middlewares/cache";

const router = Router();

/**
 * @openapi
 * /api/courses:
 *   get:
 *     tags: [Courses]
 *     summary: Danh sách khóa học (public)
 *     description: Lấy danh sách khóa học công khai, hỗ trợ tìm kiếm và phân trang
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 12
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Tìm theo tên khóa học
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Lọc theo danh mục
 *     responses:
 *       200:
 *         description: Danh sách khóa học + pagination
 */
router.get("/", publicCache(60), validate(listCoursesQuery, "query"), ctrl.listCourses);

/**
 * @openapi
 * /api/courses/me/list:
 *   get:
 *     tags: [Courses]
 *     summary: Khóa học của tôi
 *     description: Lấy danh sách khóa học user đã đăng ký, kèm tiến độ + chứng chỉ
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách khóa học đã đăng ký
 *       401:
 *         description: Chưa đăng nhập
 */
router.get("/me/list", authenticate, ctrl.listMyCourses);

/**
 * @openapi
 * /api/courses/{id}:
 *   get:
 *     tags: [Courses]
 *     summary: Chi tiết khóa học
 *     description: Xem chi tiết một khóa học. Anonymous xem được metadata + preview videos.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Thông tin chi tiết khóa học
 *       404:
 *         description: Không tìm thấy
 */
router.get("/:id", validate(idParam, "params"), optionalAuth, ctrl.getCourseDetail);

export default router;
