# Kiến trúc Backend

Tài liệu này mô tả kiến trúc của API server **Trader Community** — một ứng dụng Express 4 + TypeScript + Prisma 5 chạy trên MySQL, cổng `5000`. Nội dung tập trung vào kiến trúc phân lớp, pipeline middleware, cách mount router, định dạng response/lỗi, cơ chế xác thực — phân quyền và cấu hình môi trường có kiểm tra.

> Toàn bộ mã nguồn backend nằm trong `backend/src/`. Điểm khởi động (entry point) là `backend/src/index.ts`.

## 1. Kiến trúc phân lớp

Backend tuân theo mô hình phân lớp rõ ràng: mỗi tầng có một trách nhiệm riêng và chỉ phụ thuộc vào tầng kề bên dưới. Nhờ đó logic nghiệp vụ được tách khỏi tầng HTTP và tầng truy cập dữ liệu.

| Tầng | Thư mục | Trách nhiệm |
| --- | --- | --- |
| **Routes** | `backend/src/routes/` | Khai báo endpoint, gắn middleware (xác thực, validate, rate limit, cache), ánh xạ sang controller. Chứa chú thích OpenAPI cho Swagger. |
| **Controllers** | `backend/src/controllers/` | Bóc tham số từ `req` (params/query/body/user), gọi service, trả response qua helper `success`/`created`. Bắt lỗi và đẩy về `next(err)`. **Không** chứa logic nghiệp vụ. |
| **Services** | `backend/src/services/` | Toàn bộ logic nghiệp vụ: truy vấn/ghi DB qua Prisma, tính tiến độ, sinh token, ghi audit log, gửi email... Ném `AppError` khi có lỗi nghiệp vụ. |
| **Prisma (ORM)** | `backend/src/utils/prisma.ts` | Một instance `PrismaClient` dùng chung, ánh xạ sang MySQL. |

Ngoài bốn tầng cốt lõi còn có các module hỗ trợ cắt ngang (cross-cutting):

- `backend/src/middlewares/` — xác thực (`auth.ts`), validate (`validate.ts`), rate limit (`rateLimit.ts`), requestId (`requestId.ts`), cache (`cache.ts`), upload (`upload.ts`), cookie (`cookies.ts`), error handler (`errorHandler.ts`).
- `backend/src/validations/` — schema Zod cho body/query/params (`auth.ts`, `video.ts`, `admin.ts`, `common.ts`).
- `backend/src/utils/` — tiện ích dùng chung: `response.ts` (envelope), `errors.ts` (lớp lỗi), `logger.ts` (pino), `prisma.ts`, `swagger.ts`, `sentry.ts`.
- `backend/src/config/` — `env.ts`, nạp và kiểm tra biến môi trường.
- `backend/src/types/` — kiểu chia sẻ (`api.ts`).

### Sơ đồ luồng một request

```mermaid
flowchart LR
    Client([Client]) -->|HTTP| MW[Pipeline middleware]
    MW --> Router[Routes\nbackend/src/routes]
    Router -->|validate + auth| Ctrl[Controllers\nbackend/src/controllers]
    Ctrl --> Svc[Services\nbackend/src/services]
    Svc --> Prisma[(Prisma Client)]
    Prisma --> DB[(MySQL)]
    Svc -.->|throw AppError| EH[errorHandler]
    Ctrl -.->|next err| EH
    Ctrl -->|success / created| Client
    EH -->|ok:false| Client
```

### Ví dụ xuyên suốt một tính năng

Lấy danh sách khóa học công khai (`GET /api/courses`):

1. **Route** `backend/src/routes/courseRoutes.ts` gắn `publicCache(60)` + `validate(listCoursesQuery, "query")` rồi gọi `ctrl.listCourses`.
2. **Controller** `backend/src/controllers/courseController.ts` đọc `req.query`, gọi `courseService.listPublicCourses(q)`, trả `success(res, result)`.
3. **Service** `backend/src/services/courseService.ts` dựng `where` (lọc `deletedAt: null`, `isActive: true`, tìm kiếm, phân trang) và chạy `prisma.course.count` + `prisma.course.findMany` song song, trả `{ items, pagination }`.

Controller cố tình "mỏng": nó không biết gì về Prisma, chỉ điều phối. Toàn bộ điều kiện lọc, phân trang, tính tiến độ đều nằm trong service.

## 2. Pipeline middleware

Thứ tự đăng ký middleware trong `backend/src/index.ts` quyết định cách request được xử lý. Dưới đây là pipeline theo **đúng thứ tự** trong code:

```mermaid
flowchart TD
    A[trust proxy = 1] --> B[requestId]
    B --> C[pino-http logger]
    C --> D[helmet - CSP siết khi prod]
    D --> E[cors - whitelist origin]
    E --> F[compression]
    F --> G[express.json limit 1mb]
    G --> H[cookie-parser]
    H --> I[globalRateLimiter 300/phút]
    I --> J[static /uploads]
    J --> K[swagger /api-docs]
    K --> L[health + feature routers]
    L --> M[notFoundHandler 404]
    M --> N[errorHandler]
```

Chi tiết từng bước (tham chiếu `backend/src/index.ts`):

| # | Middleware | Cấu hình | Vai trò |
| --- | --- | --- | --- |
| 0 | `app.set("trust proxy", 1)` | tin proxy đầu tiên | Lấy đúng IP client (qua `X-Forwarded-For`) khi chạy sau reverse proxy — quan trọng cho rate limit. |
| 1 | `requestId` | `backend/src/middlewares/requestId.ts` | Gán `req.id` (lấy từ header `X-Request-Id` nếu có, không thì sinh 8 byte hex) và echo lại qua header `X-Request-Id`. |
| 2 | `pino-http` | logger `backend/src/utils/logger.ts` | Log mọi request kèm `reqId`; serializer rút gọn `req` (method, url) và `res` (statusCode). |
| 3 | `helmet` | CSP **bật** khi `isProd`, tắt khi dev (để Vite HMR chạy được); `crossOriginEmbedderPolicy: false` | Thêm các header bảo mật. CSP prod cho phép `frame-src` YouTube & Vimeo (nhúng video bài học). |
| 4 | `cors` | `origin` so khớp `corsOrigins` (whitelist từ env), `credentials: true` | Cho phép gửi cookie cross-origin; request không có `origin` (server-to-server, curl) được chấp nhận; origin lạ bị chặn bằng `Error`. |
| 5 | `compression` | mặc định | Nén gzip response. |
| 6 | `express.json` | `limit: "1mb"` | Parse body JSON, chặn payload quá lớn. |
| 7 | `cookie-parser` | mặc định | Đọc cookie httpOnly (refresh token) vào `req.cookies`. |
| 8 | `globalRateLimiter` | 300 request / 60s / IP (`backend/src/middlewares/rateLimit.ts`) | Hàng rào chống lạm dụng toàn cục. Các limiter chặt hơn (login, refresh, sensitive) gắn riêng ở route. |
| 9 | static `/uploads` | `express.static("uploads")`, `maxAge: "7d"`, `Cross-Origin-Resource-Policy: cross-origin` | Phục vụ file đã upload (tài liệu PDF/Word, thumbnail). |
| 10 | Swagger | `swaggerUi.serve` + `setup` tại `/api-docs`; spec JSON tại `/api-docs.json` | Giao diện tài liệu API tương tác. |
| 11 | Root `/` + health | `/`, `/api/health`, `/api/health/live`, `/api/health/ready` | Trang giới thiệu API và các probe liveness/readiness. |
| 12 | Feature routers | mount dưới `/api` và `/api/v1` (xem mục 3) | 7 nhóm route nghiệp vụ. |
| 13 | `notFoundHandler` | `backend/src/middlewares/errorHandler.ts` | Trả 404 `ROUTE_NOT_FOUND` cho route không khớp. **Phải đăng ký sau cùng** trong nhóm route. |
| 14 | `errorHandler` | `backend/src/middlewares/errorHandler.ts` | Middleware lỗi 4 tham số, **phải là middleware cuối cùng**. |

> Thứ tự rất quan trọng: `requestId` đặt trước logger để mọi log có `reqId`; `cookie-parser` đặt trước router để controller đọc được refresh cookie; `notFoundHandler` và `errorHandler` luôn ở cuối.

Ngoài pipeline toàn cục, một số middleware được gắn **theo route** thay vì toàn cục:

- `validate(schema, source)` — `backend/src/middlewares/validate.ts`: parse `req.body|query|params` bằng Zod và **ghi đè** bằng giá trị đã coerce (ví dụ `page` chuỗi → số), ném `ZodError` để `errorHandler` xử lý.
- `authenticate` / `optionalAuth` / `requireAdmin` — `backend/src/middlewares/auth.ts` (xem mục 5).
- `publicCache(n)` / `noStore` — `backend/src/middlewares/cache.ts`: set header `Cache-Control`.
- `loginRateLimiter`, `refreshRateLimiter`, `sensitiveRateLimiter` — `backend/src/middlewares/rateLimit.ts`.
- `thumbnailUpload`, `videoUpload`, `documentUpload` — `backend/src/middlewares/upload.ts` (multer).

## 3. Mount router dưới `/api` và alias `/api/v1`

Bảy router nghiệp vụ được khai báo trong một mảng và mount **hai lần**: một lần dưới `/api` (bề mặt hiện hành cho client cũ) và một lần dưới `/api/v1` (bề mặt tương thích về sau). Trích `backend/src/index.ts`:

```ts
const featureRouters: Array<[string, express.Router]> = [
  ["auth", authRoutes],
  ["courses", courseRoutes],
  ["videos", videoRoutes],
  ["categories", categoryRoutes],
  ["settings", settingsRoutes],
  ["certificates", certificateRoutes],
  ["admin", adminRoutes],
];
for (const prefix of ["/api", "/api/v1"]) {
  for (const [segment, router] of featureRouters) {
    app.use(`${prefix}/${segment}`, router);
  }
}
```

Hệ quả: ví dụ `GET /api/courses` và `GET /api/v1/courses` trỏ tới **cùng một router**, hành vi giống hệt nhau. Không cần duplicate code; chỉ cần thêm một phần tử vào mảng `featureRouters` là endpoint có mặt ở cả hai prefix.

| Segment | Router file | Tiền tố đầy đủ |
| --- | --- | --- |
| `auth` | `backend/src/routes/authRoutes.ts` | `/api/auth`, `/api/v1/auth` |
| `courses` | `backend/src/routes/courseRoutes.ts` | `/api/courses`, `/api/v1/courses` |
| `videos` | `backend/src/routes/videoRoutes.ts` | `/api/videos`, `/api/v1/videos` |
| `categories` | `backend/src/routes/categoryRoutes.ts` | `/api/categories`, `/api/v1/categories` |
| `settings` | `backend/src/routes/settingsRoutes.ts` | `/api/settings`, `/api/v1/settings` |
| `certificates` | `backend/src/routes/certificateRoutes.ts` | `/api/certificates`, `/api/v1/certificates` |
| `admin` | `backend/src/routes/adminRoutes.ts` | `/api/admin`, `/api/v1/admin` |

Các endpoint hệ thống (`/`, `/api/health*`) được khai báo trực tiếp trên `app`, **không** qua mảng router, nên chỉ có dưới `/api`.

Xem danh sách 64 endpoint đầy đủ tại [API Reference](06-api-reference.md).

## 4. Định dạng response và lỗi

### Response thành công — envelope `{ ok, data }`

Mọi phản hồi thành công đi qua helper trong `backend/src/utils/response.ts`:

```ts
export interface ApiSuccess<T> {
  ok: true;
  data: T;
  message?: string;
}

export function success<T>(res, data, message?, statusCode = 200) { ... }
export function created<T>(res, data, message = "Tạo thành công") { ... } // 201
```

Ví dụ body trả về:

```json
{
  "ok": true,
  "data": {
    "items": [ /* ... */ ],
    "pagination": { "page": 1, "pageSize": 12, "total": 42, "totalPages": 4 }
  }
}
```

> Phía client (frontend/adminDashboard) dùng axios interceptor tự bóc tách `.data`, nên code gọi API nhận thẳng phần `data` mà không phải xử lý lớp envelope.

### Response lỗi — `{ ok: false, error: { code, message, details? } }`

Mọi lỗi được tập trung tại `errorHandler` (`backend/src/middlewares/errorHandler.ts`). Hình dạng chuẩn:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ",
    "details": [{ "field": "email", "message": "..." }]
  }
}
```

`errorHandler` phân loại lỗi theo thứ tự và ánh xạ sang HTTP status + `code`:

| Loại lỗi nguồn | HTTP | `code` | Ghi chú |
| --- | --- | --- | --- |
| `ZodError` (validate fail) | 400 | `VALIDATION_ERROR` | `details` liệt kê `{ field, message }` từng issue. |
| `AppError` (lỗi nghiệp vụ tự định nghĩa) | theo `err.status` | theo `err.code` | Xem bảng lớp lỗi bên dưới. |
| MulterError `LIMIT_FILE_SIZE` | 413 | `PAYLOAD_TOO_LARGE` | "File quá lớn". |
| MulterError khác | 400 | `BAD_REQUEST` | "Upload không hợp lệ". |
| Prisma `P2002` (unique) | 409 | `CONFLICT` | "Dữ liệu đã tồn tại", kèm `meta`. |
| Prisma `P2025` (not found) | 404 | `NOT_FOUND` | "Không tìm thấy dữ liệu". |
| Prisma `P2003` (FK) | 409 | `CONFLICT` | "Dữ liệu đang được tham chiếu...". |
| Prisma `P2000` (quá dài) | 400 | `BAD_REQUEST` | "Giá trị vượt quá độ dài cho phép". |
| Lỗi không xác định | 500 | `INTERNAL_ERROR` | Log đầy đủ qua `logger.error` (kèm path, method); client chỉ thấy "Lỗi máy chủ". |
| Route không khớp (`notFoundHandler`) | 404 | `ROUTE_NOT_FOUND` | "Không tìm thấy route `<METHOD> <path>`". |

Các lớp lỗi nghiệp vụ định nghĩa trong `backend/src/utils/errors.ts` — service ném ra, controller `next(err)`, `errorHandler` bắt:

| Lớp | HTTP | `code` |
| --- | --- | --- |
| `BadRequestError` | 400 | `BAD_REQUEST` |
| `UnauthorizedError` | 401 | `UNAUTHORIZED` |
| `ForbiddenError` | 403 | `FORBIDDEN` |
| `NotFoundError` | 404 | `NOT_FOUND` |
| `ConflictError` | 409 | `CONFLICT` |
| `LockedError` | 423 | `LOCKED` |
| `TooManyRequestsError` | 429 | `TOO_MANY_REQUESTS` |

> Các rate limiter trong `rateLimit.ts` tự trả thẳng body lỗi `{ ok: false, error: { code: "TOO_MANY_REQUESTS", ... } }` với HTTP 429 (không đi qua `errorHandler`), nhưng giữ đúng định dạng envelope lỗi để client xử lý thống nhất.

## 5. Xác thực JWT và phân quyền

Cơ chế xác thực nằm trong `backend/src/middlewares/auth.ts`. Access token là JWT (TTL 15 phút) gửi qua header `Authorization: Bearer <token>`; refresh token (TTL 7 ngày, có rotation) lưu DB và gửi qua cookie httpOnly.

### Trích xuất và xác minh token

```ts
function extractAccessToken(req): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}
```

Payload access token (`AccessPayload` trong `backend/src/services/tokenService.ts`): `{ sub: number, username: string, role: "admin" | "user" }`. Hàm `verifyAccessToken` dùng `jwt.verify` với `JWT_ACCESS_SECRET`; token sai/hết hạn ném `UnauthorizedError("Token không hợp lệ hoặc đã hết hạn")`.

### Ba middleware xác thực

| Middleware | Hành vi khi **có** token hợp lệ | Khi **không** có / token sai |
| --- | --- | --- |
| `authenticate` | Gán `req.user = { id, username, role }`, `next()`. | Không có token → `UnauthorizedError("Vui lòng đăng nhập")`. Token sai → `next(err)` (401). **Chặn** request. |
| `optionalAuth` | Gán `req.user` rồi `next()`. | Bỏ qua, coi như ẩn danh (`req.user` undefined), vẫn `next()`. Token sai cũng được nuốt lặng lẽ và coi như ẩn danh. |
| `requireAdmin` | Nếu `req.user.role === "admin"` → `next()`. | Không có `req.user` → `UnauthorizedError`. Có nhưng không phải admin → `ForbiddenError("Chỉ admin được truy cập")` (403). |

`req.user` được gắn vào kiểu mở rộng `AuthRequest extends Request`, nên controller đọc `req.user!.id` (route đã `authenticate`) hoặc `req.user?.id` (route `optionalAuth`).

### Phân quyền admin theo chuỗi

Toàn bộ router admin được bảo vệ bằng một dòng duy nhất ở đầu file (`backend/src/routes/adminRoutes.ts`):

```ts
router.use(authenticate, requireAdmin);
```

Nghĩa là **mọi** endpoint dưới `/api/admin/*` (và `/api/v1/admin/*`) bắt buộc đăng nhập + vai trò admin. Các endpoint nhạy cảm bổ sung còn gắn thêm `sensitiveRateLimiter` (mặc định 10 request / 60s, key theo `user.id` nếu đã đăng nhập, ngược lại theo IP).

Ví dụ ba mức bảo vệ trên route khóa học (`backend/src/routes/courseRoutes.ts`):

```ts
router.get("/", publicCache(60), validate(listCoursesQuery, "query"), ctrl.listCourses); // public
router.get("/me/list", authenticate, ctrl.listMyCourses);                                 // cần đăng nhập
router.get("/:id", validate(idParam, "params"), optionalAuth, ctrl.getCourseDetail);      // tùy chọn
```

> Với `optionalAuth`, controller `getCourseDetail` truyền `req.user?.id` xuống service: khách ẩn danh xem được metadata khóa học, người đã đăng nhập xem kèm tiến độ học.

Chi tiết refresh token rotation, lockout, 2FA xem ở tài liệu xác thực; mô hình bảng `RefreshToken`, `LoginAttempt`, `AuditLog` xem [Cơ sở dữ liệu](07-co-so-du-lieu.md).

## 6. Cấu hình môi trường có kiểm tra

Biến môi trường được nạp và **kiểm tra ngay khi khởi động** bằng Zod trong `backend/src/config/env.ts`. Nếu thiếu hoặc sai định dạng, tiến trình **dừng ngay** (`process.exit(1)`) thay vì chạy với cấu hình sai:

```ts
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}
export const env = parsed.data;
```

Một số quy tắc kiểm tra đáng chú ý:

| Biến | Kiểu / ràng buộc | Mặc định |
| --- | --- | --- |
| `NODE_ENV` | enum `development` \| `test` \| `production` | `development` |
| `PORT` | số nguyên dương (coerce) | `5000` |
| `LOG_LEVEL` | enum pino | `info` |
| `DATABASE_URL` | chuỗi, **bắt buộc** (`min(1)`) | — |
| `JWT_ACCESS_SECRET` | chuỗi **≥ 32 ký tự** | — |
| `JWT_REFRESH_SECRET` | chuỗi **≥ 32 ký tự** | — |
| `JWT_ACCESS_TTL` | chuỗi | `15m` |
| `JWT_REFRESH_TTL` | chuỗi | `7d` |
| `CORS_ORIGINS` | chuỗi (tách bằng dấu phẩy) | `http://localhost:5173,http://localhost:5174` |
| `COOKIE_SECURE` | transform `"true"` → boolean | `false` |
| `COOKIE_DOMAIN` | tùy chọn | — |
| `LOGIN_RATE_LIMIT_MAX` / `_WINDOW_MS` | số nguyên dương | `5` / `60000` |
| `SENSITIVE_RATE_LIMIT_MAX` / `_WINDOW_MS` | số nguyên dương | `10` / `60000` |
| `LOGIN_LOCKOUT_THRESHOLD` | số nguyên dương | `10` |
| `LOGIN_LOCKOUT_WINDOW_MIN` | số nguyên dương | `60` |
| `LOGIN_LOCKOUT_DURATION_MIN` | số nguyên dương | `30` |
| `BCRYPT_ROUNDS` | số nguyên, **10 ≤ x ≤ 15** | `12` |
| `SMTP_HOST/PORT/USER/PASS` | tùy chọn (chuỗi rỗng → `undefined`) | — |
| `SMTP_SECURE` | transform boolean | `false` |
| `SMTP_FROM` | chuỗi | `Trader Community <no-reply@trader-community.local>` |
| `APP_URL` | chuỗi | `http://localhost:5173` |

Hai giá trị dẫn xuất được export cùng `env`:

- `corsOrigins` — tách `CORS_ORIGINS` theo dấu phẩy, `trim`, lọc rỗng → mảng dùng cho whitelist CORS.
- `isProd` — `env.NODE_ENV === "production"`, dùng để bật CSP siết và các guard production.

### Guard production khi khởi động

Trong `backend/src/index.ts`, sau khi mount router, có cảnh báo nếu chạy production mà cookie chưa bật cờ Secure:

```ts
if (isProd && !env.COOKIE_SECURE) {
  logger.warn("COOKIE_SECURE is false in production — refresh tokens will not have the Secure flag...");
}
```

Server lắng nghe trên `env.PORT`, đăng ký **graceful shutdown** cho `SIGTERM`/`SIGINT`: gọi `server.close()` rồi `process.exit(0)`, và hard-exit sau 10 giây nếu chưa đóng xong.

### Prisma Client dùng chung

`backend/src/utils/prisma.ts` export một instance `PrismaClient` duy nhất, bật log `["warn", "error"]` khi dev và chỉ `["error"]` khi không phải dev. Mọi service import default từ file này, tránh tạo nhiều kết nối DB.

---

⬅️ [Tổng quan kiến trúc](01-tong-quan.md) · [API Reference](06-api-reference.md) · [Cơ sở dữ liệu](07-co-so-du-lieu.md) ➡️
