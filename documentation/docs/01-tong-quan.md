# Tổng quan hệ thống

**Trader Community** là nền tảng học giao dịch tài chính (trading education) được xây dựng làm đồ án tốt nghiệp (DATN). Tài liệu này mô tả bức tranh tổng thể: hệ thống là gì, gồm những ứng dụng nào, phục vụ ai và cung cấp những tính năng chính nào. Đây là điểm khởi đầu để đọc các trang tài liệu chi tiết phía sau.

## 1. Trader Community là gì

Trader Community là một website khóa học trading: học viên xem các bài học (video hoặc tài liệu), hệ thống ghi nhận tiến độ học, và tự động cấp **chứng chỉ** khi học viên hoàn thành 100% một khóa học. Toàn bộ giao diện hiển thị bằng **tiếng Việt**.

Một đặc điểm quan trọng về mô hình vận hành: **học viên không tự đăng ký tài khoản**. Theo mô tả ở `README.md`, quản trị viên (admin) tạo tài khoản thủ công sau khi học viên liên hệ (qua Zalo). Vì vậy hệ thống tập trung mạnh vào khâu quản trị tài khoản, cấp quyền học (enrollment) và bảo mật đăng nhập, thay vì luồng đăng ký công khai.

### Mục tiêu

- Cung cấp nơi tổ chức và phân phối nội dung học trading dưới nhiều định dạng (video, PDF, Word, Markdown, văn bản).
- Theo dõi tiến độ học tập của từng học viên theo từng bài học và từng khóa.
- Tự động cấp và **xác thực công khai** chứng chỉ hoàn thành khóa học.
- Cung cấp công cụ quản trị: quản lý khóa học, người dùng, phân quyền học và cấu hình hệ thống.
- Đảm bảo bảo mật đăng nhập ở mức thực tế: băm mật khẩu, JWT có refresh rotation, khóa tài khoản khi thử sai nhiều lần, rate limit và 2FA TOTP tùy chọn.

### Bối cảnh DATN

Dự án được thực hiện như một sản phẩm hoàn chỉnh phục vụ bảo vệ đồ án tốt nghiệp: có đầy đủ backend API, hai giao diện web (học viên và quản trị), tài liệu API (Swagger), kiểm thử tự động (Vitest + Supertest), CI/CD (GitHub Actions) và cấu hình triển khai Docker (`docker-compose.prod.yml`).

## 2. Kiến trúc ba ứng dụng

Mã nguồn được tổ chức thành ba thư mục anh em trong `d:\HUANGJUNFENG\DATN\Trader_Community\`:

| Ứng dụng | Thư mục | Vai trò | Cổng dev | Công nghệ lõi |
| --- | --- | --- | --- | --- |
| **Backend** | `backend/` | API server, xử lý nghiệp vụ, truy cập CSDL, sinh PDF chứng chỉ | `5000` | Express 4 + TypeScript + Prisma 5 + MySQL |
| **Frontend** | `frontend/` | Web cho học viên (xem khóa học, học bài, theo dõi tiến độ, chứng chỉ) | `5173` | Vite 5 + React 18 + TypeScript + TailwindCSS 3 |
| **Admin Dashboard** | `adminDashboard/` | Trang quản trị (quản lý khóa học, người dùng, phân quyền, thống kê) | `5174` | Vite 5 + React 18 + TypeScript + Tailwind 3 + Recharts |

Cả hai ứng dụng web (frontend và adminDashboard) giao tiếp với cùng một backend qua HTTP REST. Backend lắng nghe ở cổng `5000`, expose API dưới base path `/api` (kèm alias tương thích `/api/v1`), và đọc/ghi dữ liệu trên **MySQL**. Quy ước này được xác minh trong `backend/src/index.ts` (mount các router dưới cả `/api` và `/api/v1`) và trong các file `vite.config.ts` của hai frontend (cổng `5173` và `5174`).

```mermaid
flowchart TD
    subgraph Trinh_duyet["Trình duyệt người dùng"]
        FE["Frontend học viên<br/>React + Vite<br/>localhost:5173"]
        AD["Admin Dashboard<br/>React + Vite<br/>localhost:5174"]
    end

    BE["Backend API<br/>Express + TypeScript + Prisma<br/>localhost:5000<br/>base path /api (alias /api/v1)"]
    DB[("MySQL<br/>12 model Prisma")]
    FS["Lưu trữ tĩnh<br/>/uploads (tài liệu, ảnh)"]

    FE -- "HTTP REST (axios)" --> BE
    AD -- "HTTP REST (axios)" --> BE
    BE -- "Prisma Client (SQL)" --> DB
    BE -- "đọc/ghi file" --> FS
```

Một số đặc điểm kỹ thuật của backend (xác minh trong `backend/src/index.ts`):

- **CORS theo whitelist origin** + cho phép cookie (`credentials: true`).
- **Helmet** bật Content Security Policy chặt ở môi trường production (tắt ở dev để Vite HMR hoạt động).
- Phục vụ file tĩnh đã upload tại `/uploads` (cache 7 ngày, header `Cross-Origin-Resource-Policy: cross-origin`).
- **Swagger UI** tại `/api-docs` và spec JSON tại `/api-docs.json`.
- Các endpoint **health**: `GET /api/health` (liveness), `GET /api/health/live`, `GET /api/health/ready` (kiểm tra kết nối DB, trả 503 khi DB lỗi).
- Bảy nhóm route được mount: `auth`, `courses`, `videos`, `categories`, `settings`, `certificates`, `admin`.

> Response envelope thống nhất dạng `{ ok, data }`; client axios tự bóc trường `data`. Chi tiết xem [API Reference](06-api-reference.md).

## 3. Đối tượng người dùng

Hệ thống phục vụ ba nhóm đối tượng, phân biệt theo trạng thái đăng nhập và vai trò (`role ∈ { user, admin }`):

| Đối tượng | Trạng thái | Quyền truy cập tiêu biểu |
| --- | --- | --- |
| **Khách** | Chưa đăng nhập | Xem danh sách & chi tiết khóa học, xem các bài học được đánh dấu xem thử miễn phí (`isFreePreview`), xem cấu hình công khai (tên site, Zalo), **xác thực chứng chỉ công khai** qua mã code. |
| **Học viên (user)** | Đã đăng nhập, `role = user` | Học các khóa được cấp quyền (enrollment), xem bài học (video/tài liệu), lưu tiến độ xem, đánh dấu hoàn thành bài, nhận và tải chứng chỉ, đổi mật khẩu, bật/tắt 2FA. |
| **Quản trị viên (admin)** | Đã đăng nhập, `role = admin` | Toàn bộ quyền học viên, cộng thêm quản trị: tạo/sửa/xóa khóa học & bài học, quản lý người dùng, cấp/thu hồi quyền học (enrollment), quản lý danh mục, cấu hình hệ thống và xem thống kê dashboard. |

Lưu ý: vì học viên không tự đăng ký, admin là người tạo tài khoản. Tài khoản mới có cờ `mustChangePassword = true` (mặc định trong schema), buộc đổi mật khẩu ngay lần đăng nhập đầu tiên. Tài khoản admin mặc định sau khi seed là `admin / Admin@123`. Chi tiết phân quyền xem [Xác thực & phân quyền](08-luong-nghiep-vu.md).

## 4. Tính năng chính theo nhóm

### Học khóa học (video & tài liệu)

- Mỗi khóa học (`Course`) gồm nhiều bài học (model `Video` — đại diện cho mọi loại nội dung).
- Bài học có cột `contentType ∈ { video, pdf, word, markdown, text }` (xác minh trong `backend/prisma/schema.prisma`, mặc định `video`):
  - **video** → dùng `videoUrl` + `provider` (mặc định `url`; tự nhận diện YouTube / Vimeo / Cloudflare Stream / URL thô khi dán link).
  - **pdf / word** → file tài liệu upload, phục vụ qua `/uploads`.
  - **markdown / text** → nội dung lưu trực tiếp trong cột `contentText`.
- Cờ `isFreePreview` cho phép xem một bài học mà không cần đăng nhập (phục vụ marketing).
- Học viên xem nội dung qua component `LessonContent` ở frontend; bài không phải video được đánh dấu hoàn thành bằng nút thủ công.

### Tiến độ học tập

- Tiến độ xem từng bài lưu ở model `UserVideo` (vị trí/giây đã xem, trạng thái hoàn thành).
- Quan hệ học viên ↔ khóa học lưu ở `UserCourse`; quyền được cấp học lưu ở `Enrollment` (có thể đặt `expiresAt`).
- Hệ thống tính phần trăm hoàn thành của mỗi khóa dựa trên số bài đã hoàn thành.

### Chứng chỉ & xác thực công khai

- Khi học viên đạt 100% một khóa, hệ thống **tự động cấp chứng chỉ** (`Certificate`).
- Chứng chỉ xuất ra PDF bằng PDFKit, nhúng font **Be Vietnam Pro** (`backend/assets/fonts`) để hiển thị đúng tiếng Việt.
- Có **trang xác thực công khai** không cần đăng nhập: frontend `/verify/:code` và backend `GET /api/certificates/:code.pdf` (tải PDF) cùng endpoint verify theo mã code.

### Quản trị (khóa học, người dùng, phân quyền)

- **Khóa học & danh mục**: CRUD khóa học, bật/tắt hiển thị, sắp xếp lại thứ tự bài học (`PUT /reorder`), quản lý danh mục (`Category`).
- **Người dùng**: CRUD, tìm kiếm/lọc/phân trang, thao tác hàng loạt (bulk toggle/delete), xuất CSV.
- **Phân quyền học (enrollment)**: admin gán học viên vào khóa học, có thể đặt thời hạn.
- **Cấu hình & thống kê**: quản lý `Setting` (whitelist key), xem dashboard tổng quan / chuỗi thời gian / top khóa học (Recharts).
- **Upload**: ảnh thumbnail (resize → webp) và tài liệu (PDF/Word) qua multer.

### Giao diện theme sáng/tối

- Cả frontend và adminDashboard hỗ trợ đầy đủ **theme sáng và tối** thông qua các token CSS variable; frontend mặc định dark. Giao diện chỉ dùng tiếng Việt (đã bỏ song ngữ).

### Bảo mật & 2FA

- Mật khẩu băm bằng **bcrypt** (`BCRYPT_ROUNDS=12`).
- **JWT** access token (TTL 15 phút, gửi qua header `Authorization: Bearer`) + refresh token (TTL 7 ngày, lưu DB, gửi qua cookie httpOnly) có **rotation** và phát hiện tái sử dụng.
- **Khóa đăng nhập** sau 10 lần sai trong 60 phút (khóa 30 phút), **rate limit** cho login và các hành động nhạy cảm.
- **Bắt buộc đổi mật khẩu lần đầu** (`mustChangePassword`).
- **2FA TOTP** tùy chọn (speakeasy + qrcode, `window: 1`).
- **Soft delete** bằng cột `deletedAt`, kèm **audit log** (`AuditLog`) và nhật ký đăng nhập (`LoginAttempt`).

Chi tiết xem [Xác thực & phân quyền](08-luong-nghiep-vu.md) và [Cơ sở dữ liệu](07-co-so-du-lieu.md).

## 5. Công nghệ sử dụng theo từng ứng dụng

### Backend (`backend/`)

| Hạng mục | Công nghệ |
| --- | --- |
| Runtime / ngôn ngữ | Node.js + TypeScript 5 |
| Web framework | Express 4 |
| ORM / CSDL | Prisma 5 (`@prisma/client`) + MySQL |
| Auth | jsonwebtoken (JWT), bcryptjs, speakeasy + qrcode (2FA TOTP) |
| Bảo mật / hạ tầng | helmet, cors, express-rate-limit, cookie-parser, compression |
| Tài liệu API | swagger-jsdoc + swagger-ui-express (`/api-docs`) |
| File & media | multer (upload), sharp (resize ảnh → webp), pdfkit (chứng chỉ PDF) |
| Email | nodemailer (fallback console khi chưa cấu hình SMTP) |
| Logging | pino + pino-http (+ pino-pretty ở dev) |
| Validation | zod 3 |
| Xuất dữ liệu | @fast-csv/format (CSV) |
| Kiểm thử | Vitest + Supertest |

### Frontend học viên (`frontend/`)

| Hạng mục | Công nghệ |
| --- | --- |
| Build / ngôn ngữ | Vite 5 + TypeScript 5 + React 18 |
| Styling | TailwindCSS 3 (theme sáng/tối qua CSS variable) |
| Định tuyến | react-router-dom 6 |
| HTTP | axios (interceptor tự refresh token) |
| Form & validation | react-hook-form + @hookform/resolvers + zod 4 |
| Nội dung | react-markdown + remark-gfm, react-player (video) |
| UI / tiện ích | lucide-react (icon), sonner (toast), @dnd-kit (kéo-thả), recharts |
| Kiểm thử | Vitest + Testing Library |

### Admin Dashboard (`adminDashboard/`)

| Hạng mục | Công nghệ |
| --- | --- |
| Build / ngôn ngữ | Vite 5 + TypeScript 5 + React 18 |
| Styling | TailwindCSS 3 (theme sáng/tối qua CSS variable) |
| Định tuyến | react-router-dom 6 |
| HTTP | axios |
| Form & validation | react-hook-form + @hookform/resolvers + zod 4 |
| Biểu đồ / thống kê | **recharts** |
| UI / tiện ích | lucide-react, sonner, @dnd-kit, react-player |
| Kiểm thử | Vitest + Testing Library |

> Hai ứng dụng frontend dùng chung phần lớn stack; điểm khác biệt chính là adminDashboard tập trung vào biểu đồ/thống kê (recharts) và có component Select dropdown tùy biến cùng favicon bánh răng riêng.

## Đọc tiếp

- [Kiến trúc hệ thống](03-kien-truc-backend.md)
- [Cài đặt & chạy local](02-cai-dat-va-chay.md)
- [API Reference](06-api-reference.md)
- [Cơ sở dữ liệu](07-co-so-du-lieu.md)
- [Xác thực & phân quyền](08-luong-nghiep-vu.md)

Trang sau ➡️ [Kiến trúc hệ thống](03-kien-truc-backend.md)
