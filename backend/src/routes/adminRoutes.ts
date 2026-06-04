import { Router } from "express";
import * as admin from "../controllers/adminController";
import * as enrollment from "../controllers/enrollmentController";
import * as dashboard from "../controllers/dashboardController";
import * as upload from "../controllers/uploadController";
import * as category from "../controllers/categoryController";
import * as settings from "../controllers/settingsController";
import { authenticate, requireAdmin } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { thumbnailUpload, videoUpload, documentUpload } from "../middlewares/upload";
import { sensitiveRateLimiter } from "../middlewares/rateLimit";
import {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
  createCourseSchema,
  updateCourseSchema,
  createVideoSchema,
  updateVideoSchema,
  reorderVideosSchema,
  listUsersQuery,
  paginationQuery,
  enrollmentCreateSchema,
  enrollmentUpdateSchema,
  enrollmentListQuery,
  bulkIdsSchema,
  bulkToggleSchema,
  createCategorySchema,
  updateCategorySchema,
  settingsUpdateSchema,
} from "../validations/admin";
import { idParam, courseIdParam } from "../validations/common";

const router = Router();

router.use(authenticate, requireAdmin);

// ─────────────────── Dashboard ───────────────────

/**
 * @openapi
 * /api/admin/dashboard:
 *   get:
 *     tags: [Admin - Dashboard]
 *     summary: Dashboard tổng quan (legacy)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Thống kê tổng quan
 */
router.get("/dashboard", admin.dashboard);

/**
 * @openapi
 * /api/admin/dashboard/overview:
 *   get:
 *     tags: [Admin - Dashboard]
 *     summary: Tổng quan hệ thống
 *     description: Tổng user, tổng courses, tổng enrollments, certificates issued
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Các chỉ số tổng quan
 */
router.get("/dashboard/overview", dashboard.overview);

/**
 * @openapi
 * /api/admin/dashboard/timeseries:
 *   get:
 *     tags: [Admin - Dashboard]
 *     summary: Dữ liệu thống kê theo thời gian
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Số ngày lấy dữ liệu
 *     responses:
 *       200:
 *         description: Mảng timeseries
 */
router.get("/dashboard/timeseries", dashboard.timeseries);

/**
 * @openapi
 * /api/admin/dashboard/top-courses:
 *   get:
 *     tags: [Admin - Dashboard]
 *     summary: Top khóa học nhiều lượt đăng ký
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách top courses
 */
router.get("/dashboard/top-courses", dashboard.topCourses);

// ─────────────────── Users ───────────────────

/**
 * @openapi
 * /api/admin/users/export.csv:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Xuất danh sách users ra CSV
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: File CSV
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get("/users/export.csv", admin.exportUsersCsv);

/**
 * @openapi
 * /api/admin/users/bulk/toggle:
 *   post:
 *     tags: [Admin - Users]
 *     summary: Bật/tắt nhiều users cùng lúc
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ids, isActive]
 *             properties:
 *               ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 */
router.post("/users/bulk/toggle", validate(bulkToggleSchema), admin.bulkToggle);

/**
 * @openapi
 * /api/admin/users/bulk/delete:
 *   post:
 *     tags: [Admin - Users]
 *     summary: Xóa nhiều users cùng lúc
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ids]
 *             properties:
 *               ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Xóa thành công
 */
router.post("/users/bulk/delete", validate(bulkIdsSchema), admin.bulkDelete);

/**
 * @openapi
 * /api/admin/users:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Danh sách users
 *     security:
 *       - bearerAuth: []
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
 *           default: 20
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [admin, student]
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Danh sách users + pagination
 *   post:
 *     tags: [Admin - Users]
 *     summary: Tạo user mới
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password, fullName]
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *               fullName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [admin, student]
 *                 default: student
 *     responses:
 *       201:
 *         description: User đã tạo
 *       409:
 *         description: Username đã tồn tại
 */
router.get("/users", validate(listUsersQuery, "query"), admin.listUsers);
router.post("/users", validate(createUserSchema), admin.createUser);

/**
 * @openapi
 * /api/admin/users/{id}:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Cập nhật user (alias của PATCH)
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
 *             $ref: '#/components/schemas/UserUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *       404:
 *         description: Không tìm thấy user
 *   patch:
 *     tags: [Admin - Users]
 *     summary: Cập nhật một phần user (gồm bật/tắt isActive — idempotent)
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
 *             $ref: '#/components/schemas/UserUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *       404:
 *         description: Không tìm thấy user
 *   delete:
 *     tags: [Admin - Users]
 *     summary: Xóa user (soft delete)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã xóa
 *       404:
 *         description: Không tìm thấy user
 */
// PATCH is the canonical partial-update / idempotent isActive setter; PUT kept as alias.
router.put(
  "/users/:id",
  validate(idParam, "params"),
  validate(updateUserSchema),
  admin.updateUser,
);
router.patch(
  "/users/:id",
  validate(idParam, "params"),
  validate(updateUserSchema),
  admin.updateUser,
);
router.delete("/users/:id", validate(idParam, "params"), admin.deleteUser);

/**
 * @openapi
 * /api/admin/users/{id}/password:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Reset mật khẩu user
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
 *             required: [newPassword]
 *             properties:
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Đã reset mật khẩu
 */
router.put(
  "/users/:id/password",
  sensitiveRateLimiter,
  validate(idParam, "params"),
  validate(resetPasswordSchema),
  admin.resetUserPassword,
);

/**
 * @openapi
 * /api/admin/users/{id}/toggle-active:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Bật/tắt trạng thái user
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã toggle trạng thái
 */
router.put("/users/:id/toggle-active", validate(idParam, "params"), admin.toggleUser);

// ─────────────────── Courses ───────────────────

/**
 * @openapi
 * /api/admin/courses:
 *   get:
 *     tags: [Admin - Courses]
 *     summary: Danh sách khóa học (admin)
 *     security:
 *       - bearerAuth: []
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
 *           default: 20
 *     responses:
 *       200:
 *         description: Danh sách courses + pagination
 *   post:
 *     tags: [Admin - Courses]
 *     summary: Tạo khóa học mới
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *               categoryId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Khóa học đã tạo
 */
router.get("/courses", validate(paginationQuery, "query"), admin.listAdminCourses);
router.post("/courses", validate(createCourseSchema), admin.createCourse);

/**
 * @openapi
 * /api/admin/courses/{id}:
 *   get:
 *     tags: [Admin - Courses]
 *     summary: Chi tiết khóa học (admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Chi tiết khóa học
 *   put:
 *     tags: [Admin - Courses]
 *     summary: Cập nhật khóa học (alias của PATCH)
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
 *             $ref: '#/components/schemas/CourseUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   patch:
 *     tags: [Admin - Courses]
 *     summary: Cập nhật một phần khóa học (gồm ẩn/hiện isActive — idempotent)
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
 *             $ref: '#/components/schemas/CourseUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   delete:
 *     tags: [Admin - Courses]
 *     summary: Xóa khóa học (soft delete)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã xóa
 */
router.get("/courses/:id", validate(idParam, "params"), admin.getAdminCourseDetail);
router.put(
  "/courses/:id",
  validate(idParam, "params"),
  validate(updateCourseSchema),
  admin.updateCourse,
);
router.patch(
  "/courses/:id",
  validate(idParam, "params"),
  validate(updateCourseSchema),
  admin.updateCourse,
);
router.delete("/courses/:id", validate(idParam, "params"), admin.deleteCourse);

/**
 * @openapi
 * /api/admin/courses/{id}/toggle-active:
 *   put:
 *     tags: [Admin - Courses]
 *     summary: Bật/tắt trạng thái khóa học
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã toggle trạng thái
 */
router.put("/courses/:id/toggle-active", validate(idParam, "params"), admin.toggleCourse);

// ─────────────────── Videos ───────────────────

/**
 * @openapi
 * /api/admin/courses/{courseId}/videos:
 *   get:
 *     tags: [Admin - Videos]
 *     summary: Danh sách videos của khóa học
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Danh sách videos
 *   post:
 *     tags: [Admin - Videos]
 *     summary: Thêm video vào khóa học
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, sourceUrl]
 *             properties:
 *               title:
 *                 type: string
 *               sourceUrl:
 *                 type: string
 *                 description: YouTube/Vimeo/Cloudflare Stream URL hoặc raw URL
 *               durationSeconds:
 *                 type: integer
 *               isFreePreview:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       201:
 *         description: Video đã tạo
 */
router.get(
  "/courses/:courseId/videos",
  validate(courseIdParam, "params"),
  admin.listCourseVideos,
);
router.post(
  "/courses/:courseId/videos",
  validate(courseIdParam, "params"),
  validate(createVideoSchema),
  admin.createVideo,
);

/**
 * @openapi
 * /api/admin/videos/reorder:
 *   put:
 *     tags: [Admin - Videos]
 *     summary: Sắp xếp lại thứ tự videos
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     sortOrder:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Đã cập nhật thứ tự
 */
router.put("/videos/reorder", validate(reorderVideosSchema), admin.reorderVideos);

/**
 * @openapi
 * /api/admin/videos/{id}:
 *   put:
 *     tags: [Admin - Videos]
 *     summary: Cập nhật video (alias của PATCH)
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
 *             $ref: '#/components/schemas/VideoUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   patch:
 *     tags: [Admin - Videos]
 *     summary: Cập nhật một phần video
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
 *             $ref: '#/components/schemas/VideoUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   delete:
 *     tags: [Admin - Videos]
 *     summary: Xóa video
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã xóa
 */
router.put(
  "/videos/:id",
  validate(idParam, "params"),
  validate(updateVideoSchema),
  admin.updateVideo,
);
router.patch(
  "/videos/:id",
  validate(idParam, "params"),
  validate(updateVideoSchema),
  admin.updateVideo,
);
router.delete("/videos/:id", validate(idParam, "params"), admin.deleteVideo);

// ─────────────────── Enrollments ───────────────────

/**
 * @openapi
 * /api/admin/enrollments:
 *   get:
 *     tags: [Admin - Enrollments]
 *     summary: Danh sách đăng ký khóa học
 *     security:
 *       - bearerAuth: []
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
 *           default: 20
 *       - in: query
 *         name: userId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: courseId
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Danh sách enrollments + pagination
 *   post:
 *     tags: [Admin - Enrollments]
 *     summary: Gán user vào khóa học
 *     description: Admin tạo enrollment (gán user → course) với ngày hết hạn tùy chọn
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, courseId]
 *             properties:
 *               userId:
 *                 type: integer
 *               courseId:
 *                 type: integer
 *               expiresAt:
 *                 type: string
 *                 format: date-time
 *                 description: Ngày hết hạn (tùy chọn)
 *     responses:
 *       201:
 *         description: Enrollment đã tạo
 *       409:
 *         description: User đã đăng ký khóa học này
 */
router.get("/enrollments", validate(enrollmentListQuery, "query"), enrollment.list);
router.post("/enrollments", validate(enrollmentCreateSchema), enrollment.create);

/**
 * @openapi
 * /api/admin/enrollments/{id}:
 *   put:
 *     tags: [Admin - Enrollments]
 *     summary: Cập nhật enrollment (alias của PATCH)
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
 *             $ref: '#/components/schemas/EnrollmentUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   patch:
 *     tags: [Admin - Enrollments]
 *     summary: Cập nhật một phần enrollment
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
 *             $ref: '#/components/schemas/EnrollmentUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   delete:
 *     tags: [Admin - Enrollments]
 *     summary: Xóa enrollment
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã xóa
 */
router.put(
  "/enrollments/:id",
  validate(idParam, "params"),
  validate(enrollmentUpdateSchema),
  enrollment.update,
);
router.patch(
  "/enrollments/:id",
  validate(idParam, "params"),
  validate(enrollmentUpdateSchema),
  enrollment.update,
);
router.delete("/enrollments/:id", validate(idParam, "params"), enrollment.remove);

// ─────────────────── Uploads ───────────────────

/**
 * @openapi
 * /api/admin/uploads/thumbnail:
 *   post:
 *     tags: [Admin - Uploads]
 *     summary: Upload ảnh thumbnail
 *     description: Upload ảnh multipart, tự động resize → webp
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: URL ảnh đã upload
 */
router.post(
  "/uploads/thumbnail",
  sensitiveRateLimiter,
  thumbnailUpload.single("file"),
  upload.uploadThumbnail,
);

/**
 * @openapi
 * /api/admin/uploads/video:
 *   post:
 *     tags: [Admin - Uploads]
 *     summary: Upload file video
 *     description: Upload video multipart (MP4/WEBM/OGG/MOV/MKV), lưu vào uploads/videos và trả về URL phát.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: URL video đã upload
 */
router.post("/uploads/video", videoUpload.single("file"), upload.uploadVideo);

/**
 * @openapi
 * /api/admin/uploads/document:
 *   post:
 *     tags: [Admin - Uploads]
 *     summary: Upload tài liệu bài học
 *     description: Upload PDF/DOC/DOCX/MD/TXT… lưu vào uploads/documents và trả URL.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: URL tài liệu đã upload
 */
router.post("/uploads/document", documentUpload.single("file"), upload.uploadDocument);

// ─────────────────── Categories ───────────────────

/**
 * @openapi
 * /api/admin/categories:
 *   get:
 *     tags: [Admin - Categories]
 *     summary: Danh sách categories (admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách categories
 *   post:
 *     tags: [Admin - Categories]
 *     summary: Tạo category mới
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *     responses:
 *       201:
 *         description: Category đã tạo
 */
router.get("/categories", category.listAdmin);
router.post("/categories", validate(createCategorySchema), category.create);

/**
 * @openapi
 * /api/admin/categories/{id}:
 *   put:
 *     tags: [Admin - Categories]
 *     summary: Cập nhật category (alias của PATCH)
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
 *             $ref: '#/components/schemas/CategoryUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   patch:
 *     tags: [Admin - Categories]
 *     summary: Cập nhật một phần category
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
 *             $ref: '#/components/schemas/CategoryUpdate'
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *   delete:
 *     tags: [Admin - Categories]
 *     summary: Xóa category
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Đã xóa
 */
router.put(
  "/categories/:id",
  validate(idParam, "params"),
  validate(updateCategorySchema),
  category.update,
);
router.patch(
  "/categories/:id",
  validate(idParam, "params"),
  validate(updateCategorySchema),
  category.update,
);
router.delete("/categories/:id", validate(idParam, "params"), category.remove);

// ─────────────────── Settings ───────────────────

/**
 * @openapi
 * /api/admin/settings:
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Lấy tất cả settings (admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Object settings
 *   put:
 *     tags: [Admin - Settings]
 *     summary: Cập nhật settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Key-value pairs (chỉ chấp nhận whitelist keys)
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 */
router.get("/settings", settings.getAdmin);
router.put("/settings", validate(settingsUpdateSchema), settings.update);

export default router;
