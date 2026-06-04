# Cài đặt & chạy local

Hướng dẫn dựng đầy đủ hệ thống **Trader Community** trên máy phát triển: cài đặt phụ thuộc, cấu hình biến môi trường, khởi tạo cơ sở dữ liệu MySQL bằng Prisma, và chạy cả 3 ứng dụng (backend + 2 frontend) ở chế độ phát triển.

> Hệ thống gồm **3 ứng dụng độc lập** chạy đồng thời: API backend (cổng `5000`), web học viên (cổng `5173`) và trang quản trị (cổng `5174`). Backend dùng MySQL làm cơ sở dữ liệu duy nhất.

---

## 1. Yêu cầu môi trường

| Thành phần | Phiên bản tối thiểu | Ghi chú |
|------------|---------------------|---------|
| **Node.js** | **18 trở lên** (khuyến nghị 18 LTS hoặc 20 LTS) | `@types/node` trong dự án pin ở `^20`. Kiểm tra: `node -v`. |
| **npm** | Đi kèm Node | Tất cả script dùng npm. Kiểm tra: `npm -v`. |
| **MySQL** | **8.x** | Cơ sở dữ liệu của backend. Prisma datasource là `mysql` (xem `backend/prisma/schema.prisma`). |
| **Git** | Bất kỳ | Để clone mã nguồn. |

### Lưu ý quan trọng cho Windows

Trên Windows, MySQL thường được cài dưới dạng **Windows Service** (ví dụ tên service là `MySQL80`). Service này **phải đang chạy** trước khi backend khởi động hoặc trước khi chạy bất kỳ lệnh Prisma nào, nếu không sẽ gặp lỗi kết nối (`P1001: Can't reach database server`).

Kiểm tra và bật service (PowerShell mở bằng quyền Administrator):

```powershell
# Liệt kê các service MySQL
Get-Service -Name "*mysql*"

# Khởi động service (thay MySQL80 bằng tên đúng trên máy bạn)
Start-Service MySQL80
```

Sau đó tạo sẵn một database rỗng trùng tên với phần cuối trong `DATABASE_URL` (mặc định là `trader_community`):

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS trader_community CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

> Khuyến nghị dùng charset `utf8mb4` để lưu đúng tiếng Việt và emoji.

---

## 2. Cấu trúc thư mục dự án

Toàn bộ mã nguồn nằm tại `d:\HUANGJUNFENG\DATN\Trader_Community\`, gồm 3 ứng dụng anh em cộng thư mục tài liệu:

```text
Trader_Community/
├── backend/          # API server — Express 4 + TypeScript + Prisma 5 + MySQL (cổng 5000)
│   ├── prisma/
│   │   ├── schema.prisma     # 12 model + datasource MySQL
│   │   ├── migrations/       # các migration đã tạo (init, categories/certificates, indexes, avatar, lesson contentType)
│   │   └── seed.ts           # dữ liệu mẫu (admin + giáo trình + settings)
│   ├── src/                  # mã nguồn server
│   │   └── config/env.ts     # nạp & kiểm tra biến môi trường bằng zod
│   ├── .env.example          # mẫu file cấu hình
│   └── package.json
├── frontend/         # Web học viên — Vite 5 + React 18 + Tailwind 3 (cổng 5173)
│   ├── vite.config.ts        # cấu hình port + proxy /api, /uploads → :5000
│   └── package.json
├── adminDashboard/   # Trang quản trị — cùng stack frontend + recharts (cổng 5174)
│   ├── vite.config.ts        # port 5174 + proxy giống frontend
│   └── package.json
└── documentation/    # Tài liệu hệ thống (Markdown) — file này nằm trong documentation/docs/
```

Cả `frontend/` và `adminDashboard/` đều cấu hình **proxy** trong `vite.config.ts`: mọi request tới `/api` và `/uploads` được chuyển tiếp sang backend `http://localhost:5000`. Nhờ vậy khi chạy dev không gặp vấn đề CORS từ trình duyệt.

---

## 3. Cài đặt phụ thuộc

Cài `node_modules` riêng cho **từng** ứng dụng (3 lần `npm install`). Mỗi app có `package.json` riêng nên không cài chung.

```bash
# Backend
cd backend
npm install

# Web học viên
cd ../frontend
npm install

# Trang quản trị
cd ../adminDashboard
npm install
```

> Trên Windows PowerShell, dùng cú pháp tương tự (PowerShell hỗ trợ `cd`): mỗi lệnh chạy trên một dòng. Tránh nối lệnh bằng `&&` nếu đang dùng Windows PowerShell 5.1.

---

## 4. Cấu hình biến môi trường backend (`backend/.env`)

Chỉ **backend** cần file `.env`. Tạo nó bằng cách sao chép từ mẫu `backend/.env.example`:

```bash
cd backend
cp .env.example .env       # macOS/Linux/Git Bash
# Windows PowerShell:
Copy-Item .env.example .env
```

Sau đó mở `backend/.env` và chỉnh ít nhất 2 nhóm bắt buộc: **`DATABASE_URL`** (đúng tài khoản MySQL của bạn) và **`JWT_*_SECRET`** (mỗi chuỗi tối thiểu 32 ký tự — nếu ngắn hơn server sẽ báo lỗi và thoát ngay khi khởi động, do `backend/src/config/env.ts` kiểm tra bằng zod).

Sinh secret ngẫu nhiên an toàn:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

### Giải thích từng nhóm biến

| Biến | Nhóm | Mặc định / ví dụ | Ý nghĩa |
|------|------|------------------|---------|
| `DATABASE_URL` | **Database** | `mysql://USER:PASSWORD@localhost:3306/trader_community` | Chuỗi kết nối MySQL của Prisma. Thay `USER`/`PASSWORD` và tên database cho đúng. **Bắt buộc.** |
| `NODE_ENV` | **Server** | `development` | Môi trường chạy: `development` \| `test` \| `production`. |
| `PORT` | **Server** | `5000` | Cổng HTTP của API. |
| `LOG_LEVEL` | **Server** | `info` | Mức log (pino): `fatal` \| `error` \| `warn` \| `info` \| `debug` \| `trace`. |
| `JWT_ACCESS_SECRET` | **JWT** | (≥32 ký tự) | Khóa ký access token. **Bắt buộc, ≥32 ký tự.** |
| `JWT_REFRESH_SECRET` | **JWT** | (≥32 ký tự) | Khóa ký refresh token. **Bắt buộc, ≥32 ký tự.** Khác với access secret. |
| `JWT_ACCESS_TTL` | **JWT** | `15m` | Thời hạn access token (gửi qua header `Authorization: Bearer`). |
| `JWT_REFRESH_TTL` | **JWT** | `7d` | Thời hạn refresh token (lưu DB + gửi qua cookie httpOnly, có rotation). |
| `CORS_ORIGINS` | **CORS** | `http://localhost:5173` (mẫu) | Danh sách origin được phép, **phân cách bằng dấu phẩy**. Khi chạy dev phải chứa cả **`http://localhost:5173`** và **`http://localhost:5174`** (xem mục 6). |
| `COOKIE_SECURE` | **Cookie** | `false` | `true` khi chạy HTTPS (production). Quyết định cookie refresh có cờ `Secure` hay không. |
| `COOKIE_DOMAIN` | **Cookie** | `` (rỗng) | Domain gắn cho cookie. Để trống ở local. |
| `LOGIN_RATE_LIMIT_MAX` | **Rate limit** | `5` | Số lần gọi login tối đa trong cửa sổ thời gian. |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | **Rate limit** | `60000` | Độ rộng cửa sổ rate-limit login (ms) — mặc định 60 giây. |
| `LOGIN_LOCKOUT_THRESHOLD` | **Rate limit** | `10` | Số lần đăng nhập sai trước khi khóa tài khoản. |
| `LOGIN_LOCKOUT_WINDOW_MIN` | **Rate limit** | `60` | Cửa sổ đếm số lần sai (phút). |
| `LOGIN_LOCKOUT_DURATION_MIN` | **Rate limit** | `30` | Thời gian khóa tài khoản sau khi vượt ngưỡng (phút). |
| `SENSITIVE_RATE_LIMIT_MAX` | **Rate limit** | `10` | Số request tối đa cho hành động nhạy cảm (2FA, đổi/reset mật khẩu, upload). |
| `SENSITIVE_RATE_LIMIT_WINDOW_MS` | **Rate limit** | `60000` | Cửa sổ cho rate-limit nhạy cảm (ms). |
| `BCRYPT_ROUNDS` | **Bcrypt** | `12` | Số vòng băm mật khẩu (zod giới hạn 10–15). |
| `SMTP_HOST` | **SMTP** | `` (rỗng) | Máy chủ SMTP gửi email. **Để trống → ghi email ra console** thay vì gửi thật. |
| `SMTP_PORT` | **SMTP** | `` (rỗng) | Cổng SMTP. |
| `SMTP_USER` | **SMTP** | `` (rỗng) | Tài khoản SMTP. |
| `SMTP_PASS` | **SMTP** | `` (rỗng) | Mật khẩu SMTP. |
| `SMTP_SECURE` | **SMTP** | `false` | `true` để bật TLS (thường cổng 465). |
| `SMTP_FROM` | **SMTP** | `Trader Community <no-reply@trader-community.local>` | Tên + email người gửi. |
| `APP_URL` | **APP_URL** | `http://localhost:5173` | URL công khai dùng trong link email và **trang xác thực chứng chỉ** (`/verify/:code`). |

> Tất cả biến đều có giá trị mặc định trong `backend/src/config/env.ts` ngoại trừ `DATABASE_URL`, `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET`. Lưu ý: mặc định của `CORS_ORIGINS` **trong code** đã gồm cả `5173,5174`, nhưng file `.env.example` chỉ ghi `5173` — vì vậy nếu bạn copy nguyên mẫu thì phải bổ sung `5174` (xem mục 6).

---

## 5. Khởi tạo cơ sở dữ liệu với Prisma

Chạy các lệnh sau **trong thư mục `backend/`** (sau khi đã có `.env` đúng và service MySQL đang chạy):

```bash
cd backend

# 1) Sinh Prisma Client (TypeScript) từ schema
npx prisma generate

# 2) Áp dụng migration để tạo/đồng bộ schema vào database
npx prisma migrate dev

# 3) Nạp dữ liệu mẫu (admin + giáo trình + settings)
npm run seed
```

Giải thích:

- **`npx prisma generate`** — sinh Prisma Client dựa trên `backend/prisma/schema.prisma`. Lệnh `npm install` cũng thường tự kích hoạt bước này, nhưng chạy lại để chắc chắn.
- **`npx prisma migrate dev`** — áp dụng toàn bộ migration đã có sẵn trong `backend/prisma/migrations/` (init, thêm categories/certificates/preview, perf indexes, avatar người dùng, contentType cho bài học). Lệnh này tạo bảng nếu database trống và đồng bộ tới phiên bản schema mới nhất.
  - Trường hợp chỉ muốn đẩy nhanh schema hiện tại vào DB mà **không tạo lịch sử migration** (ví dụ DB thử nghiệm), có thể dùng: `npx prisma db push`.
- **`npm run seed`** — chạy `backend/prisma/seed.ts`, tạo:
  - Tài khoản quản trị: **`admin` / `Admin@123`** (cờ `mustChangePassword=true` → buộc đổi mật khẩu ở lần đăng nhập đầu).
  - 3 settings: `zalo_phone`, `zalo_oa_url`, `site_name`.
  - Giáo trình mẫu tiếng Việt (khóa học + danh mục + nhiều bài học đủ loại `markdown` / `text` / `video`).

> Mẹo: chạy `npx prisma studio` để mở giao diện duyệt dữ liệu trực quan trên trình duyệt.

---

## 6. Chạy chế độ phát triển (cả 3 app)

Mở **3 cửa sổ terminal** riêng, mỗi app một lệnh `npm run dev`:

```bash
# Terminal 1 — Backend API  (http://localhost:5000, Swagger UI tại /api-docs)
cd backend
npm run dev

# Terminal 2 — Web học viên (http://localhost:5173)
cd frontend
npm run dev

# Terminal 3 — Trang quản trị (http://localhost:5174)
cd adminDashboard
npm run dev
```

| App | Lệnh | Cổng | URL |
|-----|------|------|-----|
| Backend API | `npm run dev` (`ts-node-dev --respawn`) | **5000** | `http://localhost:5000/api` · Swagger: `http://localhost:5000/api-docs` |
| Frontend (học viên) | `npm run dev` (`vite`) | **5173** | `http://localhost:5173` |
| Admin Dashboard | `npm run dev` (`vite`) | **5174** | `http://localhost:5174` |

### Bắt buộc: `CORS_ORIGINS` phải chứa cả 5173 và 5174

Backend chỉ chấp nhận request cross-origin từ các origin nằm trong `CORS_ORIGINS`. Để **cả** web học viên và trang quản trị gọi API được, biến này trong `backend/.env` phải liệt kê cả hai cổng:

```bash
CORS_ORIGINS="http://localhost:5173,http://localhost:5174"
```

Nếu thiếu `5174`, trang quản trị sẽ bị trình duyệt chặn vì lỗi CORS (dù proxy của Vite giúp giảm nhẹ, các lời gọi trực tiếp tới API vẫn cần origin hợp lệ). Sau khi sửa `.env`, **khởi động lại backend** để áp dụng.

> Đăng nhập quản trị lần đầu bằng `admin` / `Admin@123`, hệ thống sẽ yêu cầu đổi mật khẩu trước khi tiếp tục.

---

## 7. Build production (tóm tắt)

Mỗi app build độc lập:

```bash
# Backend: biên dịch TypeScript → dist/, rồi chạy bằng Node
cd backend
npm run build        # tsc → dist/
npm start            # node dist/index.js

# Frontend (học viên): type-check + build tĩnh → dist/
cd ../frontend
npm run build        # tsc -b && vite build
npm run preview      # xem thử bản build cục bộ

# Admin Dashboard: tương tự frontend
cd ../adminDashboard
npm run build
npm run preview
```

Lưu ý khi triển khai thật:

- Đặt `NODE_ENV="production"`, `COOKIE_SECURE="true"` (khi dùng HTTPS), cấu hình `CORS_ORIGINS` và `APP_URL` theo domain thật.
- Backend `npm start` chạy `node dist/index.js`, nên phải `npm run build` trước.
- Hai app frontend build ra thư mục tĩnh `dist/`, phục vụ qua web server (Nginx) hoặc CDN.

Chi tiết về Docker Compose, biến môi trường production và quy trình deploy xem trang [Triển khai](09-trien-khai.md). Để hiểu cấu trúc nội bộ của API server (middleware, phân lớp, bảo mật) xem [Kiến trúc Backend](03-kien-truc-backend.md).

---

⬅️ [Tổng quan hệ thống](01-tong-quan.md) · [Kiến trúc Backend](03-kien-truc-backend.md) ➡️
