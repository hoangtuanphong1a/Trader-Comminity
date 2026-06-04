# API Reference

Tài liệu tham chiếu toàn bộ endpoint HTTP của backend **Trader Community**. Mỗi endpoint được suy ra trực tiếp từ 7 file router trong `backend/src/routes/` (đã đối chiếu với middleware xác thực để xác định mức quyền). Tài liệu này hướng đến lập trình viên tích hợp client và hội đồng bảo vệ đồ án.

> Backend chạy ở cổng `5000`. Giao diện thử nghiệm trực quan có sẵn tại **Swagger UI**: `http://localhost:5000/api-docs`.

## Quy ước chung

### Base path và versioning

Toàn bộ router tính năng được mount đồng thời dưới **hai tiền tố** trong `backend/src/index.ts`:

```ts
for (const prefix of ["/api", "/api/v1"]) {
  for (const [segment, router] of featureRouters) {
    app.use(`${prefix}/${segment}`, router);
  }
}
```

- `/api/...` — surface mặc định mà client hiện tại đang dùng.
- `/api/v1/...` — alias tương thích ngược (forward-compatible), trỏ tới **cùng** router. Mọi endpoint trong tài liệu này đều có sẵn dưới cả hai tiền tố; bảng bên dưới chỉ liệt kê dạng `/api/...` cho gọn.

Bảy nhóm router (`featureRouters`): `auth`, `courses`, `videos`, `categories`, `settings`, `certificates`, `admin`.

### Header xác thực

- Access token gửi qua header: `Authorization: Bearer <accessToken>` (TTL 15 phút).
- Refresh token **không** nằm trong header mà ở **cookie httpOnly** (TTL 7 ngày, có rotation). Endpoint `POST /api/auth/refresh` đọc cookie này, không cần body.

### Envelope phản hồi thành công

Mọi phản hồi thành công đều bọc trong envelope chuẩn (`backend/src/utils/response.ts`). Client axios ở frontend tự bóc trường `data`.

```json
{
  "ok": true,
  "data": { "...": "tùy endpoint" },
  "message": "tùy chọn — chỉ có khi controller truyền vào"
}
```

- `success()` → HTTP 200, body `{ ok: true, data }`.
- `created()` → HTTP 201, body `{ ok: true, data, message: "Tạo thành công" }`.

### Định dạng lỗi

Mọi lỗi đi qua `errorHandler` (`backend/src/middlewares/errorHandler.ts`) và có dạng nhất quán:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ",
    "details": [{ "field": "username", "message": "..." }]
  }
}
```

Bảng mã lỗi & HTTP status do backend sinh ra:

| HTTP | `error.code`        | Nguồn / ý nghĩa                                              |
| ---- | ------------------- | ------------------------------------------------------------ |
| 400  | `VALIDATION_ERROR`  | Zod validate thất bại (kèm `details` theo từng field)         |
| 400  | `BAD_REQUEST`       | Upload không hợp lệ / giá trị Prisma quá dài (`P2000`)        |
| 401  | (theo `AppError`)   | Chưa đăng nhập / token sai-hết hạn                            |
| 403  | (theo `AppError`)   | Không đủ quyền (không phải admin / không có quyền học)        |
| 404  | `NOT_FOUND`         | Bản ghi Prisma không tồn tại (`P2025`)                       |
| 404  | `ROUTE_NOT_FOUND`   | Route không khớp (`notFoundHandler`)                         |
| 409  | `CONFLICT`          | Trùng dữ liệu (`P2002`) hoặc bị tham chiếu (`P2003`)          |
| 413  | `PAYLOAD_TOO_LARGE` | File upload vượt giới hạn dung lượng (Multer `LIMIT_FILE_SIZE`)|
| 429  | (rate limit)        | Vượt giới hạn tần suất (login / refresh / hành động nhạy cảm) |
| 500  | `INTERNAL_ERROR`    | Lỗi máy chủ không lường trước                                |

Ngoài ra, lỗi nghiệp vụ tùy biến (`AppError`) giữ nguyên `status` + `code` do controller định nghĩa.

### Mức quyền

Cột **Quyền** trong các bảng được suy từ middleware gắn trên route:

- **Công khai** — không có `authenticate` (hoặc chỉ có `optionalAuth`: vẫn truy cập được khi chưa đăng nhập, nhưng phản hồi có thể khác nếu đã đăng nhập).
- **Cần đăng nhập (user)** — có `authenticate`.
- **Admin** — có `authenticate` **và** `requireAdmin` (router admin gọi `router.use(authenticate, requireAdmin)` ở đầu, áp cho toàn bộ endpoint con).

---

## Auth — `/api/auth`

File: `backend/src/routes/authRoutes.ts`. Có rate limiter riêng cho `login`, `refresh` và các hành động nhạy cảm (đổi mật khẩu, 2FA).

| Method | Endpoint                   | Quyền                | Mô tả                                                                            |
| ------ | -------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| POST   | `/api/auth/login`          | Công khai            | Đăng nhập username/password (+ `twoFactorCode` nếu bật 2FA). Trả accessToken + set cookie refresh. |
| POST   | `/api/auth/refresh`        | Công khai (qua cookie)| Cấp access token mới từ refresh token trong cookie; rotate refresh token.        |
| POST   | `/api/auth/logout`         | Cần đăng nhập (user) | Đăng xuất — revoke (xóa) refresh token của phiên.                                |
| GET    | `/api/auth/me`             | Cần đăng nhập (user) | Lấy thông tin user đang đăng nhập.                                               |
| PATCH  | `/api/auth/me`             | Cần đăng nhập (user) | Cập nhật hồ sơ cá nhân (họ tên, email, số điện thoại). Không đổi username/role.   |
| POST   | `/api/auth/avatar`         | Cần đăng nhập (user) | Upload ảnh đại diện (multipart `file`); crop vuông → webp; trả hồ sơ đã cập nhật.|
| POST   | `/api/auth/change-password`| Cần đăng nhập (user) | Đổi mật khẩu (rate-limited). Yêu cầu `currentPassword` + `newPassword`.           |
| POST   | `/api/auth/2fa/setup`      | Cần đăng nhập (user) | Khởi tạo 2FA TOTP — trả secret + URL QR code để quét.                            |
| POST   | `/api/auth/2fa/activate`   | Cần đăng nhập (user) | Kích hoạt 2FA bằng mã TOTP 6 chữ số.                                             |
| POST   | `/api/auth/2fa/disable`    | Cần đăng nhập (user) | Tắt 2FA.                                                                          |

**Tổng: 10 endpoint.**

---

## Courses — `/api/courses`

File: `backend/src/routes/courseRoutes.ts`. Danh sách công khai được cache 60 giây (`publicCache(60)`).

| Method | Endpoint               | Quyền                | Mô tả                                                                                    |
| ------ | ---------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| GET    | `/api/courses`         | Công khai            | Danh sách khóa học công khai; hỗ trợ `page`, `pageSize`, `search`, `categoryId`. Cache 60s.|
| GET    | `/api/courses/me/list` | Cần đăng nhập (user) | Khóa học user đã đăng ký, kèm tiến độ học + chứng chỉ.                                    |
| GET    | `/api/courses/:id`     | Công khai (`optionalAuth`) | Chi tiết một khóa học. Khách xem metadata + video preview; đã đăng nhập/có quyền xem đầy đủ.|

**Tổng: 3 endpoint.**

---

## Videos (bài học) — `/api/videos`

File: `backend/src/routes/videoRoutes.ts`. Model `Video` là đơn vị "bài học" tổng quát (video, pdf, word, markdown, text).

| Method | Endpoint                    | Quyền                | Mô tả                                                                                  |
| ------ | --------------------------- | -------------------- | -------------------------------------------------------------------------------------- |
| GET    | `/api/videos/:id`           | Công khai (`optionalAuth`) | Lấy nội dung bài học. Bài free-preview xem được khi chưa login; bài khác cần quyền học.|
| POST   | `/api/videos/:id/progress`  | Cần đăng nhập (user) | Báo cáo tiến độ: `lastPosition`, `watchSeconds`, `completed`. Lưu vào `UserVideo`.      |

**Tổng: 2 endpoint.**

---

## Categories — `/api/categories`

File: `backend/src/routes/categoryRoutes.ts`. (Các thao tác CRUD danh mục nằm ở nhóm Admin.)

| Method | Endpoint           | Quyền     | Mô tả                                                            |
| ------ | ------------------ | --------- | ---------------------------------------------------------------- |
| GET    | `/api/categories`  | Công khai | Danh sách danh mục kèm số lượng khóa học mỗi danh mục. Cache 60s.|

**Tổng: 1 endpoint.**

---

## Settings — `/api/settings`

File: `backend/src/routes/settingsRoutes.ts`. Chỉ trả các cài đặt công khai (số Zalo, tên site...). Cài đặt quản trị nằm ở nhóm Admin.

| Method | Endpoint                    | Quyền     | Mô tả                                                            |
| ------ | --------------------------- | --------- | ---------------------------------------------------------------- |
| GET    | `/api/settings`             | Công khai | Lấy các cài đặt công khai (object key-value). Cache 60s.         |
| GET    | `/api/settings/public`      | Công khai | Alias của `GET /api/settings`. Cache 60s.                        |
| GET    | `/api/settings/zalo-qr.png` | Công khai | Ảnh PNG QR code Zalo OA, render server-side từ URL trong settings.|

**Tổng: 3 endpoint.**

---

## Certificates — `/api/certificates`

File: `backend/src/routes/certificateRoutes.ts`. Hai endpoint xác minh & tải PDF là **công khai** để bên thứ ba kiểm tra tính hợp lệ.

| Method | Endpoint                          | Quyền                | Mô tả                                                          |
| ------ | --------------------------------- | -------------------- | -------------------------------------------------------------- |
| GET    | `/api/certificates/mine`          | Cần đăng nhập (user) | Danh sách chứng chỉ của user hiện tại.                         |
| GET    | `/api/certificates/verify/:code`  | Công khai            | Xác minh tính hợp lệ của chứng chỉ qua mã `code`.              |
| GET    | `/api/certificates/:code.pdf`     | Công khai            | Tải file PDF chứng chỉ (PDFKit, font Be Vietnam Pro) qua mã `code`.|

**Tổng: 3 endpoint.**

---

## Admin — `/api/admin`

File: `backend/src/routes/adminRoutes.ts`. **Toàn bộ** endpoint trong nhóm này yêu cầu quyền **Admin** — router gọi `router.use(authenticate, requireAdmin)` ngay đầu file, áp cho mọi route phía sau. Nhóm này gom nhiều nhóm con: Dashboard, Users, Courses, Videos, Enrollments, Uploads, Categories, Settings.

Quy ước cập nhật: hầu hết tài nguyên có **cả `PUT` và `PATCH`** trỏ về cùng controller — `PATCH` là phương thức cập nhật-một-phần / set `isActive` chuẩn (idempotent), `PUT` giữ làm alias.

### Admin · Dashboard

| Method | Endpoint                              | Quyền | Mô tả                                                         |
| ------ | ------------------------------------- | ----- | ------------------------------------------------------------- |
| GET    | `/api/admin/dashboard`                | Admin | Thống kê tổng quan (legacy).                                  |
| GET    | `/api/admin/dashboard/overview`       | Admin | Tổng quan: tổng user, courses, enrollments, certificates issued.|
| GET    | `/api/admin/dashboard/timeseries`     | Admin | Dữ liệu thống kê theo thời gian (`days`, mặc định 30).        |
| GET    | `/api/admin/dashboard/top-courses`    | Admin | Top khóa học nhiều lượt đăng ký nhất.                         |

### Admin · Users

| Method | Endpoint                               | Quyền | Mô tả                                                     |
| ------ | -------------------------------------- | ----- | --------------------------------------------------------- |
| GET    | `/api/admin/users/export.csv`          | Admin | Xuất danh sách users ra file CSV.                         |
| POST   | `/api/admin/users/bulk/toggle`         | Admin | Bật/tắt `isActive` cho nhiều user (`ids`, `isActive`).    |
| POST   | `/api/admin/users/bulk/delete`         | Admin | Xóa mềm nhiều user cùng lúc (`ids`).                      |
| GET    | `/api/admin/users`                     | Admin | Danh sách users; lọc `page`, `pageSize`, `search`, `role`, `isActive`.|
| POST   | `/api/admin/users`                     | Admin | Tạo user mới (`username`, `password`, `fullName`, ...).   |
| PUT    | `/api/admin/users/:id`                 | Admin | Cập nhật user (alias của PATCH).                          |
| PATCH  | `/api/admin/users/:id`                 | Admin | Cập nhật một phần user (gồm set `isActive`, idempotent).  |
| DELETE | `/api/admin/users/:id`                 | Admin | Xóa user (soft delete).                                   |
| PUT    | `/api/admin/users/:id/password`        | Admin | Reset mật khẩu user (rate-limited, `newPassword`).        |
| PUT    | `/api/admin/users/:id/toggle-active`   | Admin | Bật/tắt trạng thái một user.                              |

### Admin · Courses

| Method | Endpoint                                 | Quyền | Mô tả                                                  |
| ------ | ---------------------------------------- | ----- | ------------------------------------------------------ |
| GET    | `/api/admin/courses`                     | Admin | Danh sách khóa học (admin); `page`, `pageSize`.        |
| POST   | `/api/admin/courses`                     | Admin | Tạo khóa học mới (`title`, `description`, `thumbnail`, `categoryId`).|
| GET    | `/api/admin/courses/:id`                 | Admin | Chi tiết khóa học (admin).                             |
| PUT    | `/api/admin/courses/:id`                 | Admin | Cập nhật khóa học (alias của PATCH).                   |
| PATCH  | `/api/admin/courses/:id`                 | Admin | Cập nhật một phần khóa học (gồm ẩn/hiện `isActive`).   |
| DELETE | `/api/admin/courses/:id`                 | Admin | Xóa khóa học (soft delete).                            |
| PUT    | `/api/admin/courses/:id/toggle-active`   | Admin | Bật/tắt trạng thái khóa học.                           |

### Admin · Videos (bài học)

| Method | Endpoint                                  | Quyền | Mô tả                                                  |
| ------ | ----------------------------------------- | ----- | ------------------------------------------------------ |
| GET    | `/api/admin/courses/:courseId/videos`     | Admin | Danh sách bài học của một khóa.                        |
| POST   | `/api/admin/courses/:courseId/videos`     | Admin | Thêm bài học vào khóa (`title`, `sourceUrl`, ...).     |
| PUT    | `/api/admin/videos/reorder`               | Admin | Sắp xếp lại thứ tự bài học (`items: [{id, sortOrder}]`).|
| PUT    | `/api/admin/videos/:id`                   | Admin | Cập nhật bài học (alias của PATCH).                    |
| PATCH  | `/api/admin/videos/:id`                   | Admin | Cập nhật một phần bài học.                             |
| DELETE | `/api/admin/videos/:id`                   | Admin | Xóa bài học.                                           |

### Admin · Enrollments (cấp quyền học)

| Method | Endpoint                          | Quyền | Mô tả                                                      |
| ------ | --------------------------------- | ----- | ---------------------------------------------------------- |
| GET    | `/api/admin/enrollments`          | Admin | Danh sách đăng ký; lọc `page`, `pageSize`, `userId`, `courseId`.|
| POST   | `/api/admin/enrollments`          | Admin | Gán user vào khóa học (`userId`, `courseId`, `expiresAt?`).|
| PUT    | `/api/admin/enrollments/:id`      | Admin | Cập nhật enrollment (alias của PATCH).                     |
| PATCH  | `/api/admin/enrollments/:id`      | Admin | Cập nhật một phần enrollment.                              |
| DELETE | `/api/admin/enrollments/:id`      | Admin | Xóa enrollment.                                            |

### Admin · Uploads

| Method | Endpoint                          | Quyền | Mô tả                                                            |
| ------ | --------------------------------- | ----- | ---------------------------------------------------------------- |
| POST   | `/api/admin/uploads/thumbnail`    | Admin | Upload ảnh thumbnail (multipart `file`), resize → webp. Rate-limited.|
| POST   | `/api/admin/uploads/video`        | Admin | Upload file video (MP4/WEBM/OGG/MOV/MKV) vào `uploads/videos`.    |
| POST   | `/api/admin/uploads/document`     | Admin | Upload tài liệu bài học (PDF/DOC/DOCX/MD/TXT...) vào `uploads/documents`.|

### Admin · Categories

| Method | Endpoint                       | Quyền | Mô tả                                  |
| ------ | ------------------------------ | ----- | -------------------------------------- |
| GET    | `/api/admin/categories`        | Admin | Danh sách danh mục (admin).            |
| POST   | `/api/admin/categories`        | Admin | Tạo danh mục mới (`name`, `slug?`).    |
| PUT    | `/api/admin/categories/:id`    | Admin | Cập nhật danh mục (alias của PATCH).   |
| PATCH  | `/api/admin/categories/:id`    | Admin | Cập nhật một phần danh mục.            |
| DELETE | `/api/admin/categories/:id`    | Admin | Xóa danh mục.                          |

### Admin · Settings

| Method | Endpoint                  | Quyền | Mô tả                                                       |
| ------ | ------------------------- | ----- | ----------------------------------------------------------- |
| GET    | `/api/admin/settings`     | Admin | Lấy toàn bộ settings (object key-value).                    |
| PUT    | `/api/admin/settings`     | Admin | Cập nhật settings (chỉ chấp nhận các key trong whitelist).  |

**Tổng nhóm Admin: 42 endpoint** (Dashboard 4 · Users 10 · Courses 7 · Videos 6 · Enrollments 5 · Uploads 3 · Categories 5 · Settings 2).

---

## System / Health — `/api/health`

Ngoài 7 nhóm router tính năng, `backend/src/index.ts` còn đăng ký trực tiếp các endpoint hạ tầng (không nằm trong con số 64 phía trên). Tất cả đều **công khai** (`security: []`), dùng cho liveness/readiness probe (load balancer / k8s).

| Method | Endpoint               | Quyền     | Mô tả                                                       |
| ------ | ---------------------- | --------- | ----------------------------------------------------------- |
| GET    | `/api/health`          | Công khai | Liveness — xác nhận tiến trình đang chạy (+ uptime).        |
| GET    | `/api/health/live`     | Công khai | Liveness probe (alias).                                     |
| GET    | `/api/health/ready`    | Công khai | Readiness — kiểm tra kết nối DB (200 sẵn sàng / 503 lỗi DB).|

---

## Tổng kết số lượng endpoint

| Nhóm router    | Số endpoint |
| -------------- | ----------- |
| Auth           | 10          |
| Courses        | 3           |
| Videos         | 2           |
| Categories     | 1           |
| Settings       | 3           |
| Certificates   | 3           |
| Admin          | 42          |
| **Tổng cộng**  | **64**      |

> **64 endpoint** trên 7 nhóm router tính năng (mỗi endpoint đều có thêm bản alias dưới `/api/v1/...`). Ngoài ra còn **3 endpoint health** (`/api/health`, `/api/health/live`, `/api/health/ready`) phục vụ giám sát hạ tầng.

---

⬅️ [Kiến trúc backend](03-kien-truc-backend.md) · [Cơ sở dữ liệu](07-co-so-du-lieu.md) ➡️
