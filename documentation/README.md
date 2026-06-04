# Tài liệu hệ thống — Trader Community

**Trader Community** là nền tảng học giao dịch tài chính (trading education) được xây dựng làm đồ án tốt nghiệp (DATN). Hệ thống gồm **3 ứng dụng** chạy độc lập: API backend, web cho học viên, và trang quản trị.

> Toàn bộ giao diện là **tiếng Việt**. Tài liệu này mô tả đúng trạng thái hiện tại của mã nguồn.

---

## 🗂️ Mục lục

| # | Tài liệu | Nội dung |
|---|----------|----------|
| 01 | [Tổng quan hệ thống](docs/01-tong-quan.md) | Giới thiệu, 3 ứng dụng, công nghệ, đối tượng người dùng, tính năng chính |
| 02 | [Cài đặt & chạy local](docs/02-cai-dat-va-chay.md) | Yêu cầu, biến môi trường, cài đặt, Prisma, chạy 3 app |
| 03 | [Kiến trúc Backend](docs/03-kien-truc-backend.md) | Express + Prisma, kiến trúc phân lớp, middleware, bảo mật |
| 04 | [Kiến trúc Frontend](docs/04-kien-truc-frontend.md) | React + Vite, routing, theme, API client |
| 05 | [Kiến trúc Admin](docs/05-kien-truc-admin.md) | Trang quản trị, RBAC, các màn hình nghiệp vụ |
| 06 | [API Reference](docs/06-api-reference.md) | 64 endpoint trên 7 nhóm route |
| 07 | [Cơ sở dữ liệu](docs/07-co-so-du-lieu.md) | 12 bảng, quan hệ, quy ước |
| 08 | [Luồng nghiệp vụ](docs/08-luong-nghiep-vu.md) | Xác thực/2FA, học & chứng chỉ, phân quyền |
| 09 | [Triển khai](docs/09-trien-khai.md) | Build, biến môi trường production, Docker Compose |

---

## ⚡ Thông tin nhanh

| Hạng mục | Giá trị |
|----------|---------|
| **Backend** | Express 4 + TypeScript + Prisma 5 + MySQL · cổng **5000** · base `/api` (alias `/api/v1`) |
| **Frontend (học viên)** | Vite 5 + React 18 + TailwindCSS 3 · cổng **5173** |
| **Admin Dashboard** | Vite 5 + React 18 + TailwindCSS 3 · cổng **5174** |
| **Xác thực** | JWT access (15 phút) + refresh (7 ngày, cookie httpOnly) · vai trò `admin` / `user` |
| **Envelope API** | `{ ok, data }` — client tự bóc `data` |
| **CSDL** | MySQL · 12 bảng (Prisma ORM) · soft-delete `deletedAt` |
| **API** | 64 endpoint · 7 nhóm: auth, courses, videos, categories, settings, certificates, admin |
| **Tài liệu API tương tác** | Swagger UI tại `http://localhost:5000/api-docs` |

---

## 🚀 Bắt đầu nhanh

1. Đọc [Tổng quan](docs/01-tong-quan.md) để hiểu bức tranh toàn cảnh.
2. Làm theo [Cài đặt & chạy local](docs/02-cai-dat-va-chay.md) để dựng hệ thống trên máy.
3. Tra cứu [API Reference](docs/06-api-reference.md) và [Cơ sở dữ liệu](docs/07-co-so-du-lieu.md) khi phát triển.

> 📌 Cấu trúc: mỗi tài liệu là một file Markdown độc lập trong thư mục [`docs/`](docs/), liên kết chéo với nhau bằng đường dẫn tương đối.
