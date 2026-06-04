import { Router } from "express";
import * as auth from "../controllers/authController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { avatarUpload } from "../middlewares/upload";
import {
  loginRateLimiter,
  refreshRateLimiter,
  sensitiveRateLimiter,
} from "../middlewares/rateLimit";
import {
  loginSchema,
  changePasswordSchema,
  twoFactorActivateSchema,
  updateProfileSchema,
} from "../validations/auth";

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Đăng nhập
 *     description: Đăng nhập bằng username/password. Trả về accessToken trong body và refreshToken trong httpOnly cookie.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username:
 *                 type: string
 *                 example: admin
 *               password:
 *                 type: string
 *                 example: Admin@123
 *               twoFactorCode:
 *                 type: string
 *                 description: Mã TOTP 6 chữ số (nếu đã bật 2FA)
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Đăng nhập thành công
 *       400:
 *         description: Dữ liệu không hợp lệ
 *       401:
 *         description: Sai username hoặc password
 *       429:
 *         description: Rate limit — quá nhiều lần thử
 */
router.post("/login", loginRateLimiter, validate(loginSchema), auth.login);

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token
 *     description: Dùng refresh token (trong httpOnly cookie) để lấy access token mới. Refresh token được rotate mỗi lần gọi.
 *     responses:
 *       200:
 *         description: Token mới
 *       401:
 *         description: Refresh token không hợp lệ hoặc đã hết hạn
 */
router.post("/refresh", refreshRateLimiter, auth.refresh);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Đăng xuất
 *     description: Xóa refresh token (revoke session)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Đăng xuất thành công
 */
router.post("/logout", authenticate, auth.logout);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Lấy thông tin user hiện tại
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Thông tin user
 *       401:
 *         description: Chưa đăng nhập
 */
router.get("/me", authenticate, auth.getMe);

/**
 * @openapi
 * /api/auth/me:
 *   patch:
 *     tags: [Auth]
 *     summary: Cập nhật hồ sơ cá nhân
 *     description: Cho phép user tự sửa họ tên, email, số điện thoại. Không đổi được username/role.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Hồ sơ sau khi cập nhật
 */
router.patch("/me", authenticate, validate(updateProfileSchema), auth.updateProfile);

/**
 * @openapi
 * /api/auth/avatar:
 *   post:
 *     tags: [Auth]
 *     summary: Upload ảnh đại diện
 *     description: Upload ảnh (JPEG/PNG/WEBP), crop vuông → webp, lưu và trả hồ sơ đã cập nhật.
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
 *         description: Hồ sơ sau khi cập nhật avatar
 */
router.post("/avatar", authenticate, avatarUpload.single("file"), auth.uploadAvatar);

/**
 * @openapi
 * /api/auth/change-password:
 *   post:
 *     tags: [Auth]
 *     summary: Đổi mật khẩu
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 description: "Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số, ký tự đặc biệt"
 *     responses:
 *       200:
 *         description: Đổi mật khẩu thành công
 *       400:
 *         description: Mật khẩu không đủ mạnh
 *       401:
 *         description: Mật khẩu hiện tại sai
 */
router.post(
  "/change-password",
  authenticate,
  sensitiveRateLimiter,
  validate(changePasswordSchema),
  auth.changePassword,
);

/**
 * @openapi
 * /api/auth/2fa/setup:
 *   post:
 *     tags: [Auth - 2FA]
 *     summary: Khởi tạo 2FA (TOTP)
 *     description: Trả về secret + QR code URL để user quét bằng Google Authenticator
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: QR code và secret
 */
router.post("/2fa/setup", authenticate, sensitiveRateLimiter, auth.setupTwoFactor);

/**
 * @openapi
 * /api/auth/2fa/activate:
 *   post:
 *     tags: [Auth - 2FA]
 *     summary: Kích hoạt 2FA
 *     description: Xác nhận mã TOTP để kích hoạt 2FA
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: 2FA đã kích hoạt
 *       400:
 *         description: Mã TOTP không đúng
 */
router.post(
  "/2fa/activate",
  authenticate,
  sensitiveRateLimiter,
  validate(twoFactorActivateSchema),
  auth.activateTwoFactor,
);

/**
 * @openapi
 * /api/auth/2fa/disable:
 *   post:
 *     tags: [Auth - 2FA]
 *     summary: Tắt 2FA
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 2FA đã tắt
 */
router.post("/2fa/disable", authenticate, sensitiveRateLimiter, auth.disableTwoFactor);

export default router;
