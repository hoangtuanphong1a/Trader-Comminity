# Luồng nghiệp vụ

Trang này mô tả các luồng nghiệp vụ cốt lõi của **Trader Community** dưới dạng sơ đồ tuần tự (mermaid `sequenceDiagram`) kèm giải thích từng bước. Mọi mô tả được trích xuất trực tiếp từ mã nguồn các service ở `backend/src/services/` và các trang React ở `frontend/src/`. Ba nhóm luồng chính: **(A) Xác thực & bảo mật**, **(B) Học tập & chứng chỉ**, **(C) Quản trị**.

Tham khảo kèm theo: [API Reference](06-api-reference.md) cho chi tiết endpoint và [Cơ sở dữ liệu](07-co-so-du-lieu.md) cho định nghĩa bảng/cột.

---

## (A) Xác thực & bảo mật

### A1. Đăng nhập (login)

Logic ở `backend/src/services/authService.ts` (hàm `login`), controller `backend/src/controllers/authController.ts`, route `POST /api/auth/login` trong `backend/src/routes/authRoutes.ts`.

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant FE as Frontend (React)
    participant API as authController.login
    participant SVC as authService.login
    participant LA as loginAttemptService
    participant DB as MySQL (Prisma)

    U->>FE: Nhập username + password (+ mã 2FA nếu có)
    FE->>API: POST /api/auth/login
    Note over API: Qua loginRateLimiter (5 req/60s mặc định)
    API->>SVC: login({ username, password, twoFactorCode, ip, userAgent })
    SVC->>LA: countRecentFailures(username)
    LA->>DB: COUNT loginAttempt sai trong LOGIN_LOCKOUT_WINDOW_MIN (60')
    alt Số lần sai >= LOGIN_LOCKOUT_THRESHOLD (10)
        SVC->>LA: recordLoginAttempt(false, "rate_locked")
        SVC-->>API: LockedError (423)
        API-->>FE: Lỗi tài khoản tạm khóa
    else Còn dưới ngưỡng
        SVC->>DB: findFirst user (username, deletedAt = null)
        alt Không thấy user
            SVC-->>API: UnauthorizedError "Sai username hoặc mật khẩu"
        else Có user
            Note over SVC: Kiểm tra isActive, lockedUntil
            SVC->>SVC: comparePassword(bcrypt)
            alt Sai mật khẩu
                SVC->>DB: failedLoginCount += 1
                SVC-->>API: UnauthorizedError
            else Đúng mật khẩu
                alt user.twoFactorEnabled = true
                    alt Thiếu twoFactorCode
                        SVC-->>API: AppError 401 TWO_FACTOR_REQUIRED
                        API-->>FE: Yêu cầu nhập mã 2FA
                    else Có mã
                        SVC->>SVC: verifyTwoFactorCode(secret, code)
                        Note over SVC: Sai → UnauthorizedError "Mã 2FA không đúng"
                    end
                end
                SVC->>DB: reset failedLoginCount, lockedUntil; set lastLoginAt
                SVC->>LA: recordLoginAttempt(true)
                SVC->>SVC: signAccessToken (TTL 15m)
                SVC->>DB: issueRefreshToken (hash SHA-256, TTL 7d)
                SVC->>DB: recordAudit("auth.login")
                SVC-->>API: { accessToken, refreshToken, user }
                API->>FE: setRefreshCookie (httpOnly cookie tc_refresh)
                API-->>FE: 200 { accessToken, user }
            end
        end
    end
```

**Giải thích các bước:**

1. **Chống brute-force tầng cao (lockout):** Trước khi tra cứu user, `login` gọi `countRecentFailures(username)` đếm số lần đăng nhập sai trong cửa sổ `LOGIN_LOCKOUT_WINDOW_MIN` (mặc định 60 phút). Nếu đạt `LOGIN_LOCKOUT_THRESHOLD` (mặc định 10), ném `LockedError` (HTTP 423) và ghi lý do `rate_locked`. Đây là lớp khác với `loginRateLimiter` (rate-limit theo IP/thời gian ở route).
2. **Tra cứu tài khoản:** `prisma.user.findFirst({ username, deletedAt: null })`. Không thấy → ghi `user_not_found` và trả lỗi mơ hồ "Sai username hoặc mật khẩu" (không lộ thông tin tồn tại tài khoản).
3. **Kiểm tra trạng thái:** `isActive = false` → `ForbiddenError` (lý do `inactive`); `lockedUntil` còn hiệu lực → `LockedError` (lý do `locked_until`).
4. **Đối chiếu mật khẩu:** `comparePassword` dùng bcrypt (cost `BCRYPT_ROUNDS = 12`). Sai → tăng `failedLoginCount` và trả `UnauthorizedError` (lý do `bad_password`).
5. **2FA (nếu bật):** Khi `user.twoFactorEnabled`, nếu thiếu `twoFactorCode` trả về `AppError(401, "TWO_FACTOR_REQUIRED")` để frontend hiện ô nhập mã; nếu mã sai (`verifyTwoFactorCode`) trả `UnauthorizedError`. Chi tiết verify ở mục [A5](#a5-bậttắt-2fa-totp).
6. **Đăng nhập thành công:** Reset `failedLoginCount`, xóa `lockedUntil`, cập nhật `lastLoginAt`; ghi `loginAttempt` thành công; cấp **access token** (JWT, TTL 15m) và **refresh token** (chuỗi ngẫu nhiên 48 byte, chỉ lưu **hash SHA-256** vào bảng `RefreshToken`, TTL 7d); ghi `AuditLog` action `auth.login`.
7. **Trả kết quả:** Controller đặt refresh token vào cookie httpOnly `tc_refresh` (`setRefreshCookie`) và trả về body `{ accessToken, user }`. Cookie có `path: /api/auth`, `sameSite` = `strict` khi `COOKIE_SECURE`, ngược lại `lax`.

> Trường `user` trả về gồm `mustChangePassword` và `twoFactorEnabled` để frontend quyết định bước tiếp theo (xem [A4](#a4-bắt-buộc-đổi-mật-khẩu-lần-đầu)).

### A2. Làm mới token (refresh token rotation)

Logic ở `authService.refresh` + `tokenService.rotateRefreshToken` (`backend/src/services/tokenService.ts`), route `POST /api/auth/refresh`.

```mermaid
sequenceDiagram
    participant FE as Frontend (axios)
    participant API as authController.refresh
    participant SVC as authService.refresh
    participant TS as tokenService.rotateRefreshToken
    participant DB as MySQL (RefreshToken)

    Note over FE: Access token hết hạn (401) → tự gọi refresh
    FE->>API: POST /api/auth/refresh (cookie tc_refresh)
    API->>API: Lấy raw token từ cookie hoặc body
    API->>SVC: refresh(raw, { ip, userAgent })
    SVC->>TS: rotateRefreshToken(raw)
    TS->>DB: findUnique by tokenHash (SHA-256)
    alt Không tồn tại
        TS-->>SVC: UnauthorizedError "Refresh token không hợp lệ"
    else revokedAt != null (tái sử dụng token cũ)
        TS->>DB: revoke TẤT CẢ session của user
        TS-->>SVC: UnauthorizedError "Phát hiện sử dụng lại token"
    else expiresAt < now
        TS-->>SVC: UnauthorizedError "đã hết hạn"
    else Hợp lệ
        TS->>DB: create RefreshToken mới (hash mới)
        TS->>DB: token cũ: revokedAt = now, replacedById = id mới
        TS-->>SVC: { userId, newRawToken }
        SVC->>DB: findFirst user (deletedAt null, isActive true)
        SVC->>SVC: signAccessToken mới
        SVC-->>API: { accessToken, refreshToken }
        API->>FE: setRefreshCookie (token mới)
        API-->>FE: 200 { accessToken }
    end
```

**Giải thích các bước:**

1. **Nguồn token:** Controller ưu tiên lấy refresh token từ cookie `tc_refresh`, dự phòng từ body `refreshToken`. Thiếu cả hai → `UnauthorizedError("Thiếu refresh token")`.
2. **Rotation an toàn:** `rotateRefreshToken` tra token theo `tokenHash`. Mỗi lần refresh sẽ **tạo token mới** và **thu hồi token cũ** (`revokedAt`, đồng thời liên kết `replacedById`). Token chỉ dùng một lần.
3. **Phát hiện tái sử dụng (reuse detection):** Nếu token đã `revokedAt` mà còn được dùng lại → coi là dấu hiệu rò rỉ, hệ thống **thu hồi toàn bộ session** của user đó và báo lỗi. Token hết hạn (`expiresAt < now`) cũng bị từ chối.
4. **Cấp access token mới:** Sau khi rotate, kiểm tra user còn khả dụng (`deletedAt = null`, `isActive = true`) rồi ký access token mới. Controller set lại cookie với refresh token mới.

### A3. Đăng xuất (logout)

Logic ở `authService.logout` + `tokenService.revokeRefreshToken`, route `POST /api/auth/logout` (yêu cầu `authenticate`).

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant FE as Frontend
    participant API as authController.logout
    participant SVC as authService.logout
    participant DB as MySQL

    U->>FE: Bấm Đăng xuất
    FE->>API: POST /api/auth/logout (Bearer + cookie)
    API->>SVC: logout(rawRefreshToken, userId, ctx)
    SVC->>DB: revokeRefreshToken → set revokedAt (nếu có token)
    SVC->>DB: recordAudit("auth.logout")
    API->>FE: clearRefreshCookie
    API-->>FE: 200 { loggedOut: true }
```

**Giải thích các bước:**

1. Lấy refresh token từ cookie. Nếu có, `revokeRefreshToken` đánh dấu `revokedAt` cho bản ghi token (bỏ qua lỗi nếu token không tồn tại — đảm bảo logout không bao giờ "kẹt").
2. Ghi `AuditLog` action `auth.logout` (chỉ khi xác định được `actorId`).
3. Controller xóa cookie `tc_refresh` (`clearRefreshCookie`) và trả `{ loggedOut: true }`.

### A4. Bắt buộc đổi mật khẩu lần đầu (mustChangePassword)

Logic ở `authService.changePassword`, route `POST /api/auth/change-password`. Cờ `mustChangePassword` được trả về trong payload đăng nhập (xem [A1](#a1-đăng-nhập-login)).

```mermaid
sequenceDiagram
    actor U as Người dùng (mustChangePassword = true)
    participant FE as Frontend
    participant API as authController.changePassword
    participant SVC as authService.changePassword
    participant DB as MySQL

    Note over FE: Sau login, FE thấy user.mustChangePassword = true → ép vào trang đổi mật khẩu
    U->>FE: Nhập currentPassword + newPassword
    FE->>API: POST /api/auth/change-password (Bearer)
    Note over API: Qua sensitiveRateLimiter
    API->>SVC: changePassword(userId, current, new, ctx)
    SVC->>SVC: passwordSchema.safeParse(new) — kiểm tra độ mạnh
    alt Mật khẩu yếu
        SVC-->>API: BadRequestError (thông điệp lỗi cụ thể)
    else Hợp lệ
        SVC->>DB: findFirst user
        SVC->>SVC: comparePassword(current) — sai → UnauthorizedError
        SVC->>SVC: hashPassword(new) bcrypt
        SVC->>DB: update password, set mustChangePassword = false
        SVC->>DB: revokeAllSessions(userId) — thu hồi mọi refresh token
        SVC->>DB: recordAudit("auth.change_password")
        API->>FE: clearRefreshCookie
        API-->>FE: 200 "Đổi mật khẩu thành công, vui lòng đăng nhập lại"
    end
```

**Giải thích các bước:**

1. **Khi nào kích hoạt:** Admin tạo tài khoản hoặc reset mật khẩu sẽ đặt `mustChangePassword = true`. Sau khi đăng nhập, frontend đọc `user.mustChangePassword` và buộc người dùng đổi mật khẩu trước khi dùng tiếp.
2. **Kiểm tra độ mạnh:** `passwordSchema` (trong `passwordService.ts`) xác thực mật khẩu mới; không đạt → `BadRequestError` với thông điệp cụ thể.
3. **Xác minh mật khẩu hiện tại:** Phải nhập đúng `currentPassword` (`comparePassword`), nếu sai trả `UnauthorizedError`.
4. **Cập nhật & vô hiệu hóa phiên:** Lưu hash mật khẩu mới, đặt lại `mustChangePassword = false`, và quan trọng là gọi `revokeAllSessions(userId)` để thu hồi **mọi** refresh token đang hoạt động. Controller xóa cookie và yêu cầu người dùng đăng nhập lại.

### A5. Bật/tắt 2FA (TOTP)

Logic ở `authService.setupTwoFactor` → `activateTwoFactor` → `disableTwoFactor`, dùng `backend/src/services/twoFactorService.ts` (thư viện `speakeasy` + `qrcode`). Routes: `POST /api/auth/2fa/setup`, `/2fa/activate`, `/2fa/disable`.

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant FE as Frontend
    participant API as authController
    participant SVC as authService
    participant TFA as twoFactorService
    participant DB as MySQL (User)

    rect rgb(245,245,235)
    Note over U,DB: Bước 1 — Khởi tạo (setup)
    U->>FE: Bật 2FA
    FE->>API: POST /api/auth/2fa/setup (Bearer, sensitiveRateLimiter)
    API->>SVC: setupTwoFactor(userId)
    SVC->>TFA: generateTwoFactorSetup(username)
    TFA-->>SVC: { secret (base32), otpauthUrl, qrDataUrl }
    SVC->>DB: lưu twoFactorSecret, twoFactorEnabled = false
    API-->>FE: { qrDataUrl, otpauthUrl }
    FE->>U: Hiển thị QR để quét bằng app Authenticator
    end

    rect rgb(238,243,245)
    Note over U,DB: Bước 2 — Kích hoạt (activate)
    U->>FE: Nhập mã TOTP 6 số từ app
    FE->>API: POST /api/auth/2fa/activate { code }
    API->>SVC: activateTwoFactor(userId, code)
    SVC->>TFA: verifyTwoFactorCode(secret, code) — window: 1
    alt Mã sai / chưa setup
        SVC-->>API: BadRequestError
    else Mã đúng
        SVC->>DB: twoFactorEnabled = true
        SVC->>DB: recordAudit("auth.2fa_enabled")
        API-->>FE: { twoFactorEnabled: true }
    end
    end

    rect rgb(245,238,238)
    Note over U,DB: Bước 3 — Tắt (disable)
    U->>FE: Tắt 2FA
    FE->>API: POST /api/auth/2fa/disable
    API->>SVC: disableTwoFactor(userId)
    SVC->>DB: twoFactorEnabled = false, twoFactorSecret = null
    SVC->>DB: recordAudit("auth.2fa_disabled")
    API-->>FE: { twoFactorEnabled: false }
    end
```

**Giải thích các bước:**

1. **Setup:** `generateTwoFactorSetup` tạo secret (`speakeasy.generateSecret`, độ dài 20, issuer "Trader Community"), trả về `secret` (base32), `otpauthUrl` và `qrDataUrl` (mã QR dạng data URL). Secret được lưu vào `twoFactorSecret` nhưng `twoFactorEnabled` vẫn = `false` (chưa kích hoạt). Frontend hiển thị QR cho người dùng quét bằng Google Authenticator/Authy.
2. **Activate:** Người dùng nhập mã TOTP 6 số; `verifyTwoFactorCode` kiểm tra với `window: 1` (chấp nhận lệch 1 chu kỳ 30s để bù trừ sai lệch đồng hồ). Đúng → đặt `twoFactorEnabled = true` và ghi audit `auth.2fa_enabled`. Sai hoặc chưa setup → `BadRequestError`.
3. **Disable:** Đặt `twoFactorEnabled = false` và **xóa** `twoFactorSecret` (đặt `null`), ghi audit `auth.2fa_disabled`. Sau đó việc đăng nhập không còn yêu cầu mã 2FA.

> Khi đã bật, luồng đăng nhập [A1](#a1-đăng-nhập-login) sẽ yêu cầu trường `twoFactorCode` và xác minh bằng cùng hàm `verifyTwoFactorCode`.

---

## (B) Học tập & chứng chỉ

### B1. Được cấp quyền học (Enrollment) → mở khóa học

Quyền học do admin cấp qua bảng `Enrollment` (xem [C3](#c3-phân-quyền-học-viên-enrollment)). Học viên xem danh sách khóa học của mình qua `courseService.listMyCourses` và chi tiết qua `getCourseDetail`.

```mermaid
sequenceDiagram
    actor S as Học viên
    participant FE as Frontend
    participant API as courseController
    participant SVC as courseService
    participant DB as MySQL

    S->>FE: Mở trang "Khóa học của tôi"
    FE->>API: GET /api/courses/mine (Bearer)
    API->>SVC: listMyCourses(userId)
    SVC->>DB: course (isActive, deletedAt null) + videos + category
    SVC->>DB: userVideo của user + certificate của user
    SVC->>SVC: Tính completionPercent, continueVideoId
    SVC-->>FE: Danh sách khóa + tiến độ + chứng chỉ (nếu có)
    S->>FE: Mở 1 khóa học
    FE->>API: GET /api/courses/:id (Bearer)
    API->>SVC: getCourseDetail(id, userId)
    SVC->>DB: course + videos (sortOrder asc) + userVideo
    SVC->>SVC: progressMap, watchedCount, completionPercent
    SVC-->>FE: course + danh sách bài + progress { totalVideos, watchedCount, completionPercent }
```

**Giải thích các bước:**

1. **Danh sách khóa của tôi:** `listMyCourses` lấy mọi khóa đang hoạt động kèm tiến độ. Với mỗi khóa, tính `completionPercent = round(watched/total*100)` và xác định `continueVideoId` (bài đang dở gần nhất theo `updatedAt`, hoặc bài đầu tiên) để nút "Học tiếp" trỏ tới đúng chỗ. Nếu đã có chứng chỉ, trả kèm `{ code, issuedAt }`.
2. **Chi tiết khóa học:** `getCourseDetail` trả khóa + danh sách bài (`videos` sắp theo `sortOrder`). Khi có `userId`, ghép tiến độ từng bài (`userVideo`) và tổng hợp `progress { totalVideos, watchedCount, completionPercent }`.

> Mô hình `Enrollment` cấp quyền học (có `expiresAt` tùy chọn); `UserVideo` lưu tiến độ; `UserCourse` đánh dấu hoàn thành khóa. Xem chi tiết quan hệ ở [Cơ sở dữ liệu](07-co-so-du-lieu.md).

### B2. Xem bài học (phân biệt video vs tài liệu) & ghi tiến độ

Trang xem ở `frontend/src/pages/user/VideoWatchPage.tsx`, render nội dung qua `frontend/src/components/common/LessonContent.tsx`. Backend: `videoService.getVideoForUser` (GET `/api/videos/:id`) và `videoService.markProgress` (POST `/api/videos/:id/progress`).

```mermaid
sequenceDiagram
    actor S as Học viên
    participant FE as VideoWatchPage
    participant LC as LessonContent
    participant API as videoController
    participant SVC as videoService
    participant DB as MySQL (UserVideo)

    S->>FE: Mở /videos/:id
    FE->>API: GET /api/videos/:id (optionalAuth)
    API->>SVC: getVideoForUser(id, userId?)
    Note over SVC: Anonymous chỉ xem được bài isFreePreview
    SVC->>DB: video (course active) + userVideo (progress) + siblings (prev/next)
    SVC-->>FE: video { contentType, playback, progress, nav }
    FE->>LC: Render theo contentType

    alt contentType = video
        LC->>LC: VideoPlayer (onProgress mỗi giây, onComplete khi xem hết)
        loop Mỗi 15s hoặc khi rời trang
            FE->>API: POST /videos/:id/progress { lastPosition, watchSeconds, completed:false }
        end
    else pdf / word / markdown / text
        LC->>S: iframe PDF / nút tải Word / render Markdown / pre text
        S->>FE: Bấm "Đánh dấu đã hoàn thành"
    end

    Note over FE: handleComplete → saveProgress(true)
    FE->>API: POST /videos/:id/progress { ..., completed:true }
    API->>SVC: markProgress(videoId, userId, lastPosition, watchSeconds, completed)
    SVC->>DB: upsert UserVideo (watched=true, watchedAt=now)
    alt completed = true
        SVC->>DB: COUNT total videos vs watched videos của khóa
        alt total > 0 và total === watched
            SVC->>DB: upsert UserCourse { completed:true, completedAt }
            SVC->>SVC: issueIfCompleted(userId, courseId) → cấp chứng chỉ
        end
    end
```

**Giải thích các bước:**

1. **Tải bài học:** `getVideoForUser` chỉ trả bài thuộc khóa đang hoạt động. Người chưa đăng nhập (`optionalAuth`) chỉ xem được bài có `isFreePreview = true`, ngược lại nhận `ForbiddenError`. Service trả thêm `playback` (URL phát đã resolve theo provider youtube/vimeo/cloudflare/url), `progress` (vị trí xem, đã xem chưa) và `nav` (bài trước/sau theo `sortOrder`).
2. **Phân biệt loại nội dung qua `LessonContent`:** Dựa vào `video.contentType` (mặc định `"video"`):
   - `video` → `VideoPlayer` (URL từ `playback.playbackUrl`/`videoUrl`), tự gọi `onProgress` và `onComplete`.
   - `pdf` → nhúng `<iframe>` xem trực tiếp + nút tải.
   - `word` → thẻ `DocCard` chỉ cho phép tải về (trình duyệt không xem .doc/.docx trực tiếp).
   - `markdown` → render bằng `react-markdown` + `remark-gfm` với bộ style tùy biến.
   - `text` → hiển thị nguyên văn trong `<pre>` từ `video.contentText`.
3. **Ghi tiến độ định kỳ (chỉ video):** `VideoWatchPage` lưu tiến độ mỗi `PROGRESS_SAVE_INTERVAL_MS = 15s` và khi rời trang. `handleProgress` chỉ cộng dồn thời gian xem hợp lý (bước nhảy < 10s, bỏ qua tua nhanh) vào `watchSeconds`.
4. **Đánh dấu hoàn thành:** Với video, `onComplete` kích hoạt khi xem hết; với bài **không phải video** (pdf/word/markdown/text) người dùng bấm nút **"Đánh dấu đã hoàn thành"** (`handleComplete`). Cả hai đều gọi `saveProgress(true)` → POST với `completed: true`.
5. **Cập nhật DB:** `markProgress` `upsert` bản ghi `UserVideo` (cộng dồn `watchSeconds`, đặt `watched = true`, `watchedAt = now` khi hoàn thành).
6. **Kích hoạt hoàn thành khóa:** Khi `completed = true`, service đếm tổng số bài và số bài đã xem của khóa; nếu **bằng nhau và > 0**, `upsert` `UserCourse { completed: true, completedAt }` rồi gọi `issueIfCompleted` để tự cấp chứng chỉ (xem [B3](#b3-tự-cấp-chứng-chỉ-khi-hoàn-thành-100)).

### B3. Tự cấp chứng chỉ khi hoàn thành 100%

Logic ở `backend/src/services/certificateService.ts` (`issueIfCompleted`), được `markProgress` gọi khi khóa đạt 100%.

```mermaid
sequenceDiagram
    participant SVC as videoService.markProgress
    participant CS as certificateService.issueIfCompleted
    participant DB as MySQL
    participant MAIL as emailService

    SVC->>CS: issueIfCompleted(userId, courseId)
    CS->>DB: findUnique UserCourse (userId_courseId)
    alt uc.completed != true
        CS-->>SVC: return (chưa hoàn thành, bỏ qua)
    else đã hoàn thành
        CS->>DB: findUnique Certificate (userId_courseId)
        alt Đã có chứng chỉ
            CS-->>SVC: return (idempotent — không cấp trùng)
        else Chưa có
            CS->>CS: generateCode() → "TC-YY-XXXXXXXXXXXX"
            CS->>DB: create Certificate { userId, courseId, code }
            CS->>DB: lấy user.email, course.title
            opt user có email
                CS->>MAIL: sendCertificateEmail(...)
                Note over CS,MAIL: Lỗi gửi mail được log, KHÔNG chặn việc cấp chứng chỉ
            end
        end
    end
```

**Giải thích các bước:**

1. **Điều kiện cấp:** Chỉ cấp khi `UserCourse.completed = true` (tức đã xem hết 100% bài). Nếu chưa, hàm thoát ngay.
2. **Tính idempotent:** Tra `Certificate` theo khóa duy nhất `userId_courseId`; nếu đã tồn tại thì không cấp lại — đảm bảo mỗi học viên/khóa chỉ có một chứng chỉ.
3. **Sinh mã & lưu:** `generateCode()` tạo mã dạng `TC-<2 số năm>-<12 ký tự hex hoa>` (ví dụ `TC-26-A1B2C3D4E5F6`), rồi tạo bản ghi `Certificate`.
4. **Gửi email (best-effort):** Nếu user có email, gửi `sendCertificateEmail`. Lỗi gửi mail chỉ được ghi log, không làm hỏng việc cấp chứng chỉ.

### B4. Xác thực chứng chỉ công khai & tải PDF

Routes công khai (không cần đăng nhập): `GET /api/certificates/verify/:code` và `GET /api/certificates/:code.pdf` (`backend/src/routes/certificateRoutes.ts`). Trang công khai: `frontend/src/pages/public/VerifyCertificatePage.tsx`, route `/verify/:code` trong `frontend/src/App.tsx`. PDF dựng bằng PDFKit + font Be Vietnam Pro (`certificateService.streamCertificatePdf`).

```mermaid
sequenceDiagram
    actor V as Người xác minh (công khai)
    participant FE as VerifyCertificatePage (/verify/:code)
    participant API as certificateController
    participant CS as certificateService
    participant DB as MySQL
    participant PDF as PDFKit

    V->>FE: Mở /verify/:code (hoặc nhập mã)
    FE->>API: GET /api/certificates/verify/:code
    API->>CS: getCertificateByCode(code)
    CS->>DB: findUnique Certificate + user(fullName) + course(title)
    alt Không tìm thấy
        API-->>FE: { valid: false }
    else Hợp lệ
        API-->>FE: { valid: true, certificate { code, issuedAt, user, course } }
    end

    V->>FE: Bấm "Tải PDF"
    FE->>API: GET /api/certificates/:code.pdf
    API->>CS: streamCertificatePdf(code, res)
    CS->>DB: getCertificateByCode → 404 nếu không có
    CS->>DB: getSetting("certificate_signer"), getSetting("site_name")
    CS->>PDF: dựng A4 landscape, đăng ký font Be Vietnam Pro
    PDF-->>V: stream application/pdf (inline)
```

**Giải thích các bước:**

1. **Xác minh (verify):** Endpoint công khai tra `Certificate` theo `code`. Không có → trả `{ valid: false }`; có → trả `{ valid: true, certificate: { code, issuedAt, user, course } }` để trang hiển thị tên học viên, tên khóa, ngày cấp.
2. **Tải/Xem PDF:** `downloadPdf` loại bỏ đuôi `.pdf` khỏi tham số rồi gọi `streamCertificatePdf`. Service dựng PDF khổ A4 ngang, đăng ký 3 weight font **Be Vietnam Pro** (`backend/assets/fonts`) để hiển thị tiếng Việt có dấu (PDFKit Helvetica mặc định không hỗ trợ — sẽ tự fallback Helvetica nếu thiếu file font). Tên người ký và tên site lấy từ `Setting` (`certificate_signer`, `site_name`). PDF stream với `Content-Type: application/pdf` và `Content-Disposition: inline`.

> Mã chứng chỉ in trên PDF giúp đối chiếu chéo với trang `/verify/:code`. Xem thêm bảng `Certificate` và `Setting` ở [Cơ sở dữ liệu](07-co-so-du-lieu.md).

---

## (C) Quản trị

Mọi route quản trị nằm dưới `/api/admin/*` và đi qua middleware `authenticate, requireAdmin` (`backend/src/routes/adminRoutes.ts`). Tất cả thao tác đều ghi `AuditLog` qua `recordAudit`.

### C1. Tạo / sửa khóa học

Logic ở `backend/src/services/courseService.ts` (`createCourse`, `updateCourse`, `toggleCourseActive`, `softDeleteCourse`).

```mermaid
sequenceDiagram
    actor A as Admin
    participant FE as adminDashboard
    participant API as adminController
    participant SVC as courseService
    participant DB as MySQL

    A->>FE: Tạo khóa học mới
    FE->>API: POST /api/admin/courses { title, description, thumbnail, categoryId }
    API->>SVC: createCourse(input, ctx)
    SVC->>SVC: generateUniqueSlug(title) — slugify + chống trùng
    SVC->>DB: create Course
    SVC->>DB: recordAudit("admin.course.create")
    API-->>FE: 201 Course

    A->>FE: Sửa khóa học
    FE->>API: PUT/PATCH /api/admin/courses/:id { ...fields }
    API->>SVC: updateCourse(id, input, ctx)
    SVC->>DB: findFirst (deletedAt null) → 404 nếu không có
    SVC->>DB: update Course + recordAudit("admin.course.update")

    A->>FE: Ẩn/hiện khóa
    FE->>API: PUT /api/admin/courses/:id/toggle-active
    API->>SVC: toggleCourseActive → đảo isActive + audit (show/hide)

    A->>FE: Xóa khóa (soft delete)
    FE->>API: DELETE /api/admin/courses/:id
    API->>SVC: softDeleteCourse → set deletedAt, isActive=false; soft-delete videos con
```

**Giải thích các bước:**

1. **Tạo khóa:** `createCourse` tự sinh `slug` duy nhất từ tiêu đề (`generateUniqueSlug`: bỏ dấu, chuyển `đ→d`, nối dấu gạch ngang, thêm hậu tố số nếu trùng). Ghi audit `admin.course.create`.
2. **Sửa khóa:** `updateCourse` chỉ thao tác trên khóa chưa xóa (`deletedAt = null`); không thấy → `NotFoundError`. Có thể cập nhật `title/description/thumbnail/categoryId/isActive`.
3. **Ẩn/hiện:** `toggleCourseActive` đảo `isActive`, ghi audit `admin.course.show` hoặc `admin.course.hide`.
4. **Xóa mềm:** `softDeleteCourse` đặt `deletedAt` + `isActive = false`, đồng thời **soft-delete toàn bộ video con** của khóa (`updateMany`).

### C2. Thêm bài học (upload video / tài liệu)

Logic ở `backend/src/services/videoService.ts` (`createVideo`, `updateVideo`, `reorderVideos`, `softDeleteVideo`). Upload file qua các endpoint upload riêng (multer disk).

```mermaid
sequenceDiagram
    actor A as Admin
    participant FE as adminDashboard
    participant API as adminController / uploadController
    participant SVC as videoService
    participant DB as MySQL

    opt Tải file lên trước (nếu cần)
        A->>FE: Chọn file video / tài liệu
        FE->>API: POST /api/admin/uploads/video  (MP4/WEBM/OGG/MOV/MKV)
        FE->>API: POST /api/admin/uploads/document (PDF/DOC/DOCX/MD/TXT…)
        API-->>FE: URL file đã lưu (uploads/videos | uploads/documents)
    end

    A->>FE: Thêm bài học vào khóa
    FE->>API: POST /api/admin/courses/:courseId/videos { title, contentType, videoUrl|contentText, ... }
    API->>SVC: createVideo(courseId, input, ctx)
    SVC->>DB: kiểm tra course tồn tại
    Note over SVC: contentType video → tự nhận provider (youtube/vimeo/url)<br/>markdown/text → lưu contentText, provider=url
    SVC->>DB: aggregate max sortOrder → sortOrder mới
    SVC->>DB: create Video + recordAudit("admin.video.create")
    API-->>FE: 201 Video

    A->>FE: Kéo-thả sắp xếp bài
    FE->>API: PUT /api/admin/videos/reorder { items:[{id,sortOrder}] }
    API->>SVC: reorderVideos — transaction cập nhật sortOrder hàng loạt
```

**Giải thích các bước:**

1. **Upload file (tùy chọn):** Với bài video file hoặc tài liệu, admin upload trước qua `POST /api/admin/uploads/video` (lưu `uploads/videos`) hoặc `POST /api/admin/uploads/document` (lưu `uploads/documents`, lọc theo đuôi file). Endpoint trả URL để gán vào `videoUrl` của bài.
2. **Tạo bài học:** `createVideo` xác minh khóa tồn tại rồi tạo `Video`. Tùy `contentType`:
   - `video` mà không chỉ định provider → `autoDetectProvider` nhận diện YouTube/Vimeo từ URL, mặc định `url`.
   - `markdown`/`text` → ép `provider = "url"`, `providerId = null`, lưu nội dung vào `contentText` và xóa `videoUrl`.
   - `sortOrder` mặc định = `max(sortOrder hiện có) + 1` để bài mới xếp cuối.
3. **Sửa bài:** `updateVideo` chuẩn hóa trường nội dung theo `contentType` — chuyển sang loại văn bản thì xóa dữ liệu video và ngược lại, tránh dữ liệu rác.
4. **Sắp xếp lại:** `reorderVideos` cập nhật `sortOrder` hàng loạt trong một `$transaction`. Xóa bài là soft-delete (`deletedAt`).

> Danh sách provider hỗ trợ: `url`, `youtube`, `vimeo`, `cloudflare`. Loại nội dung (`contentType`): `video`, `pdf`, `word`, `markdown`, `text`.

### C3. Phân quyền học viên (Enrollment)

Logic ở `backend/src/services/enrollmentService.ts` (`createEnrollment`, `updateEnrollment`, `deleteEnrollment`).

```mermaid
sequenceDiagram
    actor A as Admin
    participant FE as adminDashboard
    participant API as enrollmentController
    participant SVC as enrollmentService
    participant DB as MySQL (Enrollment)

    A->>FE: Gán học viên vào khóa
    FE->>API: POST /api/admin/enrollments { userId, courseId, expiresAt? }
    API->>SVC: createEnrollment(input, ctx)
    SVC->>DB: kiểm tra user & course tồn tại (deletedAt null)
    SVC->>DB: findUnique Enrollment (userId_courseId)
    alt Đã tồn tại
        SVC-->>API: ConflictError "đã được cấp khóa học này"
    else Chưa có
        SVC->>DB: create Enrollment { grantedBy: adminId, expiresAt }
        SVC->>DB: recordAudit("admin.enrollment.create")
        API-->>FE: 201 Enrollment
    end

    A->>FE: Đổi hạn / thu hồi quyền
    FE->>API: PUT/PATCH /api/admin/enrollments/:id { expiresAt }
    API->>SVC: updateEnrollment → cập nhật expiresAt + audit
    FE->>API: DELETE /api/admin/enrollments/:id
    API->>SVC: deleteEnrollment → xóa cứng bản ghi + audit
```

**Giải thích các bước:**

1. **Cấp quyền:** `createEnrollment` xác minh cả user và course đều tồn tại, sau đó chống cấp trùng bằng khóa duy nhất `userId_courseId` (trùng → `ConflictError`). Bản ghi lưu `grantedBy` (admin thực hiện) và `expiresAt` (hạn truy cập, tùy chọn). Ghi audit `admin.enrollment.create`.
2. **Cập nhật hạn:** `updateEnrollment` đổi `expiresAt` (đặt `null` = không giới hạn).
3. **Thu hồi:** `deleteEnrollment` xóa cứng bản ghi enrollment (không soft-delete) và ghi audit `admin.enrollment.delete`.

### C4. Quản lý người dùng

Routes ở `backend/src/routes/adminRoutes.ts` nhóm "Users"; xử lý ở `adminController` (gọi `backend/src/services/userService.ts`).

```mermaid
sequenceDiagram
    actor A as Admin
    participant FE as adminDashboard
    participant API as adminController
    participant DB as MySQL (User)

    A->>FE: Danh sách / tìm kiếm user
    FE->>API: GET /api/admin/users?page&pageSize&search&role&isActive
    API-->>FE: items + pagination

    A->>FE: Tạo user mới
    FE->>API: POST /api/admin/users { username, password, fullName, role, ... }
    Note over API: Hash bcrypt, đặt mustChangePassword = true
    API-->>FE: 201 User (409 nếu trùng username)

    A->>FE: Sửa / khóa-mở user
    FE->>API: PATCH /api/admin/users/:id { ...fields, isActive }
    FE->>API: PUT /api/admin/users/:id/toggle-active

    A->>FE: Reset mật khẩu
    FE->>API: PUT /api/admin/users/:id/password { newPassword } (sensitiveRateLimiter)
    Note over API: Đặt lại mật khẩu + mustChangePassword = true

    A->>FE: Xóa user
    FE->>API: DELETE /api/admin/users/:id (soft delete)

    A->>FE: Thao tác hàng loạt / xuất CSV
    FE->>API: POST /api/admin/users/bulk/toggle | bulk/delete
    FE->>API: GET /api/admin/users/export.csv
```

**Giải thích các bước:**

1. **Liệt kê & tìm kiếm:** `GET /api/admin/users` hỗ trợ phân trang và lọc theo `search`, `role`, `isActive`.
2. **Tạo user:** Mật khẩu được hash bcrypt; tài khoản mới được đặt `mustChangePassword = true` để buộc đổi ở lần đăng nhập đầu (liên kết [A4](#a4-bắt-buộc-đổi-mật-khẩu-lần-đầu)). Trùng username → `409 Conflict`.
3. **Sửa / khóa-mở:** `PATCH /users/:id` cập nhật một phần (kể cả `isActive` idempotent); `PUT /users/:id/toggle-active` đảo trạng thái.
4. **Reset mật khẩu:** `PUT /users/:id/password` (qua `sensitiveRateLimiter`) đặt mật khẩu mới và bật lại `mustChangePassword`.
5. **Xóa:** `DELETE /users/:id` là soft-delete (`deletedAt`).
6. **Hàng loạt & xuất:** Có sẵn `bulk/toggle`, `bulk/delete` và `export.csv` để vận hành theo lô.

> Chi tiết tham số request/response của từng endpoint xem tại [API Reference](06-api-reference.md). Sơ đồ quan hệ bảng và ý nghĩa cột xem [Cơ sở dữ liệu](07-co-so-du-lieu.md).

---

⬅️ [Cơ sở dữ liệu](07-co-so-du-lieu.md) · [API Reference](06-api-reference.md) ➡️
