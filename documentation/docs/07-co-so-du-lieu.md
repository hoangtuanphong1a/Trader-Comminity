# Cơ sở dữ liệu

Tài liệu này mô tả lược đồ cơ sở dữ liệu của **Trader Community**: hệ quản trị **MySQL**, truy cập qua **Prisma 5** (ORM). Toàn bộ định nghĩa nằm trong một file duy nhất `backend/prisma/schema.prisma` gồm **12 model** (bảng). Đây là nguồn chân lý (single source of truth) cho cấu trúc dữ liệu; mọi cột, kiểu, ràng buộc dưới đây được chép trực tiếp từ schema, không suy diễn.

## 1. Giới thiệu & quy ước chung

- **Hệ quản trị**: MySQL. `datasource db` dùng `provider = "mysql"`, chuỗi kết nối lấy từ biến môi trường `DATABASE_URL`.
- **ORM**: Prisma (`generator client` dùng `prisma-client-js`). Client được sinh ra để dùng trong tầng service của backend.
- **Khóa chính tự tăng**: hầu hết model dùng `id Int @id @default(autoincrement())`. Ngoại lệ là `Setting` dùng `key String @id` (khóa chính là chuỗi).
- **Ánh xạ tên snake_case**: tên model và cột viết theo kiểu camelCase trong Prisma, nhưng được ánh xạ xuống tên bảng/cột snake_case trong MySQL bằng `@@map(...)` (cấp bảng) và `@map(...)` (cấp cột). Ví dụ model `User` ↔ bảng `users`, cột `fullName` ↔ `full_name`.
- **Soft-delete (xóa mềm)**: các thực thể nghiệp vụ chính dùng cột `deletedAt DateTime?` (`deleted_at`). Bản ghi không bị xóa vật lý; thay vào đó đặt mốc thời gian xóa. Các model có soft-delete: `User`, `Course`, `Video`. Các model còn lại (`Category`, `Certificate`, `UserCourse`, `UserVideo`, `Enrollment`, các bảng hỗ trợ) **không** có `deletedAt`.
- **Timestamps**: quy ước chung gồm `createdAt DateTime @default(now())` (`created_at`) và `updatedAt DateTime @updatedAt` (`updated_at`, Prisma tự cập nhật khi UPDATE). Không phải model nào cũng có cả hai — xem chi tiết từng bảng bên dưới.
- **Quy ước xóa quan hệ**: khóa ngoại dùng `onDelete: Cascade` cho quan hệ phụ thuộc mạnh (xóa cha kéo theo con) và `onDelete: SetNull` cho quan hệ lỏng (xóa cha thì để con `NULL`). Xem cột "Ghi chú" trong từng bảng.
- **Index**: nhiều bảng khai báo `@@index([...])` để tối ưu truy vấn lọc/sắp xếp thường gặp (theo `deletedAt`, `role`, `createdAt`, khóa ngoại…).

> Tham chiếu mã nguồn: `backend/prisma/schema.prisma`.

## 2. Sơ đồ quan hệ tổng thể

Sơ đồ ERD thể hiện các thực thể chính và quan hệ giữa chúng. Lưu ý các quan hệ n-n giữa người dùng và khóa học được hiện thực bằng **bảng nối**: `Enrollment` (cấp quyền học), `UserCourse` (tiến độ/hoàn thành khóa), `Certificate` (chứng chỉ). Tiến độ xem từng bài học là `UserVideo`.

```mermaid
erDiagram
    User ||--o{ Enrollment : "được cấp quyền"
    Course ||--o{ Enrollment : "trong"
    User ||--o{ UserCourse : "tiến độ khóa"
    Course ||--o{ UserCourse : "của"
    User ||--o{ Certificate : "sở hữu"
    Course ||--o{ Certificate : "cấp cho"
    Category ||--o{ Course : "phân loại"
    Course ||--o{ Video : "gồm bài học"
    User ||--o{ UserVideo : "tiến độ xem"
    Video ||--o{ UserVideo : "được xem"
    User ||--o{ RefreshToken : "phát hành"
    User ||--o{ AuditLog : "là chủ thể"

    User {
        int id PK
        string username UK
        string role
        boolean isActive
        datetime deletedAt "soft-delete"
    }
    Course {
        int id PK
        string slug UK
        int categoryId FK
        boolean isActive
        datetime deletedAt "soft-delete"
    }
    Category {
        int id PK
        string slug UK
        int sortOrder
    }
    Video {
        int id PK
        int courseId FK
        string contentType
        int sortOrder
        datetime deletedAt "soft-delete"
    }
    Enrollment {
        int id PK
        int userId FK
        int courseId FK
        datetime expiresAt
    }
    UserCourse {
        int id PK
        int userId FK
        int courseId FK
        boolean completed
    }
    UserVideo {
        int id PK
        int userId FK
        int videoId FK
        boolean watched
    }
    Certificate {
        int id PK
        int userId FK
        int courseId FK
        string code UK
    }
    RefreshToken {
        int id PK
        int userId FK
        string tokenHash UK
    }
    AuditLog {
        int id PK
        int actorId FK
        string action
    }
```

> `LoginAttempt` và `Setting` là bảng độc lập (không có khóa ngoại ràng buộc) nên không vẽ trong sơ đồ quan hệ; xem [Mục 4](#4-các-bảng-hỗ-trợ-bảo-mật--vận-hành).

## 3. Chi tiết từng model nghiệp vụ

### 3.1. User — Người dùng (`users`)

Lưu tài khoản học viên và quản trị viên. Phân quyền bằng cột `role`.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `fullName` | `full_name` | `VarChar(100)` | Họ tên đầy đủ, bắt buộc |
| `username` | `username` | `VarChar(50)` | **Unique** — đăng nhập |
| `password` | `password` | `VarChar(255)` | Hash bcrypt (BCRYPT_ROUNDS=12) |
| `phone` | `phone` | `VarChar(20)?` | Tùy chọn |
| `email` | `email` | `VarChar(100)?` | Tùy chọn |
| `avatarUrl` | `avatar_url` | `VarChar(500)?` | URL ảnh đại diện |
| `role` | `role` | `VarChar(20)` | Mặc định `"user"`; giá trị: `admin` \| `user` |
| `isActive` | `is_active` | `Boolean` | Mặc định `true` |
| `mustChangePassword` | `must_change_password` | `Boolean` | Mặc định `true` — bắt đổi mật khẩu lần đầu |
| `twoFactorEnabled` | `two_factor_enabled` | `Boolean` | Mặc định `false` — bật 2FA TOTP |
| `twoFactorSecret` | `two_factor_secret` | `VarChar(255)?` | Secret TOTP (speakeasy) |
| `failedLoginCount` | `failed_login_count` | `Int` | Mặc định `0` — đếm đăng nhập sai |
| `lockedUntil` | `locked_until` | `DateTime?` | Thời điểm hết khóa tài khoản |
| `lastLoginAt` | `last_login_at` | `DateTime?` | Lần đăng nhập gần nhất |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |
| `deletedAt` | `deleted_at` | `DateTime?` | Soft-delete |

**Index**: `@@index([deletedAt])`, `@@index([role])`.

**Quan hệ**:
- 1-n tới `UserCourse` (`userCourses`), `UserVideo` (`userVideos`), `RefreshToken` (`refreshTokens`), `Enrollment` (`enrollments`), `Certificate` (`certificates`).
- 1-n tới `AuditLog` qua quan hệ đặt tên `"AuditLogActor"` (`auditLogsAsActor`) — người dùng là chủ thể (actor) thực hiện hành động.

### 3.2. Course — Khóa học (`courses`)

Đơn vị nội dung học tập; chứa nhiều bài học (`Video`) và thuộc một danh mục (`Category`).

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `title` | `title` | `VarChar(200)` | Tiêu đề, bắt buộc |
| `slug` | `slug` | `VarChar(220)?` | **Unique** — định danh thân thiện URL |
| `description` | `description` | `Text?` | Mô tả |
| `thumbnail` | `thumbnail` | `VarChar(500)?` | URL ảnh bìa |
| `categoryId` | `category_id` | `Int?` | FK → `Category.id`, `onDelete: SetNull` |
| `isActive` | `is_active` | `Boolean` | Mặc định `true` |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |
| `deletedAt` | `deleted_at` | `DateTime?` | Soft-delete |

**Index**: `@@index([deletedAt])`, `@@index([isActive])`, `@@index([categoryId])`, `@@index([createdAt])`.

**Quan hệ**:
- n-1 tới `Category` (`category`, nullable, `SetNull`).
- 1-n tới `Video` (`videos`), `UserCourse` (`userCourses`), `Enrollment` (`enrollments`), `Certificate` (`certificates`).

### 3.3. Category — Danh mục (`categories`)

Phân loại khóa học. Đây là model **không** có soft-delete.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `name` | `name` | `VarChar(80)` | Tên danh mục |
| `slug` | `slug` | `VarChar(100)` | **Unique** |
| `sortOrder` | `sort_order` | `Int` | Mặc định `0` — thứ tự hiển thị |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |

**Quan hệ**: 1-n tới `Course` (`courses`).

### 3.4. Video — Bài học (`videos`)

Đại diện **một bài học bất kỳ** trong khóa, không chỉ video. Loại nội dung do `contentType` quyết định ∈ `{video, pdf, word, markdown, text}`. Bài `video` dùng `videoUrl`/`provider`; `pdf`/`word` trỏ tới file upload; `markdown`/`text` lưu nội dung tại `contentText`.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `courseId` | `course_id` | `Int` | FK → `Course.id`, `onDelete: Cascade` |
| `title` | `title` | `VarChar(200)` | Tiêu đề bài học |
| `description` | `description` | `Text?` | Mô tả |
| `provider` | `provider` | `VarChar(20)` | Mặc định `"url"` — nguồn video |
| `providerId` | `provider_id` | `VarChar(255)?` | ID nội dung trên nhà cung cấp |
| `contentType` | `content_type` | `VarChar(20)` | Mặc định `"video"`; ∈ video/pdf/word/markdown/text |
| `videoUrl` | `video_url` | `VarChar(500)?` | URL video (khi là video) |
| `contentText` | `content_text` | `Text?` | Nội dung markdown/text |
| `durationSec` | `duration_sec` | `Int?` | Thời lượng (giây) |
| `sortOrder` | `sort_order` | `Int` | Mặc định `0` — thứ tự trong khóa |
| `isFreePreview` | `is_free_preview` | `Boolean` | Mặc định `false` — cho xem thử |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |
| `deletedAt` | `deleted_at` | `DateTime?` | Soft-delete |

**Index**: `@@index([courseId])`, `@@index([deletedAt])`.

**Quan hệ**:
- n-1 tới `Course` (`course`, `Cascade`).
- 1-n tới `UserVideo` (`userVideos`).

### 3.5. Certificate — Chứng chỉ (`certificates`)

Cấp khi học viên hoàn thành 100% khóa. Mỗi cặp (người dùng, khóa học) chỉ có tối đa một chứng chỉ.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `userId` | `user_id` | `Int` | FK → `User.id`, `onDelete: Cascade` |
| `courseId` | `course_id` | `Int` | FK → `Course.id`, `onDelete: Cascade` |
| `code` | `code` | `VarChar(40)` | **Unique** — mã xác thực công khai |
| `issuedAt` | `issued_at` | `DateTime` | Mặc định `now()` — ngày cấp |

**Ràng buộc**: `@@unique([userId, courseId])` — một người chỉ có một chứng chỉ cho mỗi khóa.

**Quan hệ**: n-1 tới `User` (`user`) và `Course` (`course`), cả hai `Cascade`.

> Mã `code` dùng cho trang xác thực công khai `/verify/:code` và endpoint `GET /certificates/:code.pdf`.

### 3.6. UserCourse — Tiến độ khóa học (`user_courses`)

Ghi nhận trạng thái hoàn thành khóa học của một người dùng. Là một trong các bảng nối User–Course.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `userId` | `user_id` | `Int` | FK → `User.id`, `onDelete: Cascade` |
| `courseId` | `course_id` | `Int` | FK → `Course.id`, `onDelete: Cascade` |
| `completed` | `completed` | `Boolean` | Mặc định `false` |
| `completedAt` | `completed_at` | `DateTime?` | Thời điểm hoàn thành |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |

**Ràng buộc**: `@@unique([userId, courseId])`. **Index**: `@@index([completed, completedAt])`.

**Quan hệ**: n-1 tới `User` và `Course` (cả hai `Cascade`).

### 3.7. UserVideo — Tiến độ xem bài học (`user_videos`)

Theo dõi mức độ xem từng bài học. Là cơ sở để tính phần trăm hoàn thành khóa.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `userId` | `user_id` | `Int` | FK → `User.id`, `onDelete: Cascade` |
| `videoId` | `video_id` | `Int` | FK → `Video.id`, `onDelete: Cascade` |
| `watched` | `watched` | `Boolean` | Mặc định `false` — đã hoàn thành bài |
| `watchSeconds` | `watch_seconds` | `Int` | Mặc định `0` — tổng giây đã xem |
| `lastPosition` | `last_position` | `Int` | Mặc định `0` — vị trí phát gần nhất (giây) |
| `watchedAt` | `watched_at` | `DateTime?` | Thời điểm đánh dấu hoàn thành |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |

**Ràng buộc**: `@@unique([userId, videoId])`. **Index**: `@@index([watched, watchedAt])`.

**Quan hệ**: n-1 tới `User` (`user`) và `Video` (`video`), cả hai `Cascade`.

### 3.8. Enrollment — Cấp quyền học (`enrollments`)

Quyết định người dùng có được phép học khóa nào. Có thể đặt thời hạn (`expiresAt`) và ghi nhận ai cấp (`grantedBy`).

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `userId` | `user_id` | `Int` | FK → `User.id`, `onDelete: Cascade` |
| `courseId` | `course_id` | `Int` | FK → `Course.id`, `onDelete: Cascade` |
| `grantedBy` | `granted_by` | `Int?` | ID người cấp (không ràng buộc FK) |
| `grantedAt` | `granted_at` | `DateTime` | Mặc định `now()` — thời điểm cấp |
| `expiresAt` | `expires_at` | `DateTime?` | Hạn hết quyền (null = vô thời hạn) |

**Ràng buộc**: `@@unique([userId, courseId])`. **Index**: `@@index([expiresAt])`.

**Quan hệ**: n-1 tới `User` và `Course` (cả hai `Cascade`).

## 4. Các bảng hỗ trợ bảo mật & vận hành

Bốn model phục vụ xác thực, bảo mật và cấu hình hệ thống.

### 4.1. RefreshToken — Token làm mới (`refresh_tokens`)

Lưu refresh token (đã hash) để hiện thực JWT refresh + cơ chế **rotation** (token cũ bị thay thế trỏ tới token mới).

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `userId` | `user_id` | `Int` | FK → `User.id`, `onDelete: Cascade` |
| `tokenHash` | `token_hash` | `VarChar(255)` | **Unique** — hash của token (không lưu plaintext) |
| `expiresAt` | `expires_at` | `DateTime` | Hạn hết hiệu lực (TTL 7d) |
| `revokedAt` | `revoked_at` | `DateTime?` | Thời điểm thu hồi |
| `replacedById` | `replaced_by_id` | `Int?` | ID token thay thế (rotation) |
| `ip` | `ip` | `VarChar(45)?` | IP phát hành |
| `userAgent` | `user_agent` | `VarChar(500)?` | User-Agent |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |

**Index**: `@@index([userId])`, `@@index([expiresAt])`. **Quan hệ**: n-1 tới `User` (`Cascade`).

### 4.2. AuditLog — Nhật ký kiểm toán (`audit_logs`)

Ghi lại các hành động quan trọng trong hệ thống để truy vết. `actor` là người thực hiện; nếu người này bị xóa thì `actorId` được đặt `NULL` (giữ lại log).

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `actorId` | `actor_id` | `Int?` | FK → `User.id`, `onDelete: SetNull` (quan hệ `"AuditLogActor"`) |
| `action` | `action` | `VarChar(80)` | Mã hành động |
| `targetType` | `target_type` | `VarChar(40)?` | Loại đối tượng bị tác động |
| `targetId` | `target_id` | `VarChar(80)?` | ID đối tượng (dạng chuỗi) |
| `metadata` | `metadata` | `Text?` | Dữ liệu bổ sung (thường JSON dạng chuỗi) |
| `ip` | `ip` | `VarChar(45)?` | IP |
| `userAgent` | `user_agent` | `VarChar(500)?` | User-Agent |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |

**Index**: `@@index([actorId])`, `@@index([action])`, `@@index([targetType, targetId])`, `@@index([createdAt])`. **Quan hệ**: n-1 tới `User` (`actor`, nullable, `SetNull`).

### 4.3. LoginAttempt — Lịch sử đăng nhập (`login_attempts`)

Ghi mọi lần thử đăng nhập (thành công/thất bại) để phục vụ cơ chế khóa tài khoản (10 lần sai trong 60 phút → khóa 30 phút) và phân tích bảo mật. **Không** có khóa ngoại — `username` được lưu nguyên văn vì lần thử có thể ứng với tài khoản không tồn tại.

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `id` | `id` | `Int` | Khóa chính, tự tăng |
| `username` | `username` | `VarChar(50)` | Tên đăng nhập đã thử |
| `ip` | `ip` | `VarChar(45)?` | IP nguồn |
| `userAgent` | `user_agent` | `VarChar(500)?` | User-Agent |
| `success` | `success` | `Boolean` | Mặc định `false` |
| `reason` | `reason` | `VarChar(80)?` | Lý do (vd: sai mật khẩu, bị khóa) |
| `createdAt` | `created_at` | `DateTime` | Mặc định `now()` |

**Index**: `@@index([username, createdAt])`, `@@index([ip, createdAt])`.

### 4.4. Setting — Cấu hình hệ thống (`settings`)

Bảng key-value lưu cấu hình động. **Khóa chính là chuỗi `key`** (không phải `id` tự tăng).

| Cột (Prisma) | Cột DB | Kiểu | Ghi chú / ràng buộc |
|---|---|---|---|
| `key` | `key` | `VarChar(80)` | **Khóa chính** (`@id`) |
| `value` | `value` | `Text` | Giá trị (thường JSON/chuỗi) |
| `updatedBy` | `updated_by` | `Int?` | ID người cập nhật (không ràng buộc FK) |
| `updatedAt` | `updated_at` | `DateTime` | `@updatedAt` |

## 5. Tổng hợp 12 model

| # | Model (Prisma) | Bảng MySQL | Soft-delete | Khóa chính |
|---|---|---|---|---|
| 1 | `User` | `users` | ✅ | `id` tự tăng |
| 2 | `Course` | `courses` | ✅ | `id` tự tăng |
| 3 | `Category` | `categories` | ❌ | `id` tự tăng |
| 4 | `Video` | `videos` | ✅ | `id` tự tăng |
| 5 | `Certificate` | `certificates` | ❌ | `id` tự tăng |
| 6 | `UserCourse` | `user_courses` | ❌ | `id` tự tăng |
| 7 | `UserVideo` | `user_videos` | ❌ | `id` tự tăng |
| 8 | `Enrollment` | `enrollments` | ❌ | `id` tự tăng |
| 9 | `RefreshToken` | `refresh_tokens` | ❌ | `id` tự tăng |
| 10 | `AuditLog` | `audit_logs` | ❌ | `id` tự tăng |
| 11 | `LoginAttempt` | `login_attempts` | ❌ | `id` tự tăng |
| 12 | `Setting` | `settings` | ❌ | `key` (chuỗi) |

## 6. Liên kết liên quan

- Cách dữ liệu này được sử dụng trong các luồng nghiệp vụ (đăng ký học, theo dõi tiến độ, cấp chứng chỉ): xem [Luồng nghiệp vụ](08-luong-nghiep-vu.md).
- Danh sách endpoint thao tác lên các bảng này: xem [API Reference](06-api-reference.md).

⬅️ [API Reference](06-api-reference.md) · [Luồng nghiệp vụ](08-luong-nghiep-vu.md) ➡️
