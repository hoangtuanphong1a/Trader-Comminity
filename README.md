# Trader Community

Website khóa học trading. User không tự đăng ký — admin tạo tài khoản thủ công sau khi user liên hệ qua Zalo. Backend Node.js + Prisma + MySQL, frontend React + Vite.

## Kiến trúc

```
┌────────────┐       ┌──────────────┐       ┌──────────┐
│  Browser   │ HTTPS │   nginx      │ proxy │ Backend  │
│  (SPA)     ├──────►│  (frontend   ├──────►│ (Express │
│            │       │   container) │       │ + Prisma)│
└────────────┘       └──────────────┘       └─────┬────┘
                                                  │
                                            ┌─────▼────┐
                                            │  MySQL 8 │
                                            └──────────┘
```

- **Auth**: access JWT (15 min) trong header + refresh token (7 ngày) trong httpOnly cookie, rotate on every refresh, reuse-detection revokes all sessions
- **2FA**: TOTP (speakeasy) tùy chọn cho admin
- **Soft delete** + audit log + login attempt log
- **Provider-based video**: YouTube / Vimeo / Cloudflare Stream / raw URL — auto-detect khi paste link
- **Free preview**: video flag `isFreePreview` cho phép xem không cần login (marketing)
- **Certificate PDF** auto-issue khi user hoàn thành 100% khóa học
- **Email** qua nodemailer (welcome + certificate), fallback console-log nếu chưa cấu hình SMTP

---

## Phát triển local

### Yêu cầu

- Node 20.x
- MySQL 8 (đã cài local hoặc dùng docker compose `mysql` service)

### Setup

```bash
# 1. Backend
cd backend
cp .env.example .env       # cập nhật DATABASE_URL, JWT secrets
npm install
npx prisma migrate dev     # tạo DB + apply migrations
npm run seed               # admin / Admin@123 (mustChangePassword=true)
npm run dev                # http://localhost:5000 — Swagger /api-docs

# 2. Frontend
cd ../frontend
npm install
npm run dev                # http://localhost:5173 (Vite proxy /api & /uploads → :5000)
```

### Test

```bash
# Backend (cần MySQL test DB)
cd backend
# Tạo DB test 1 lần
mysql -uroot -p -e "CREATE DATABASE trader_community_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
DATABASE_URL="mysql://USER:PASS@localhost:3306/trader_community_test" npx prisma migrate deploy
DATABASE_URL="mysql://USER:PASS@localhost:3306/trader_community_test" npm test

# Frontend
cd ../frontend
npm test
```

### Type-check

```bash
cd backend  && npm run typecheck
cd frontend && npm run typecheck
```

---

## Deploy production

### Bước 1: chuẩn bị `.env` ở repo root

```env
# MySQL
MYSQL_ROOT_PASSWORD=change-me-strong
MYSQL_DATABASE=trader_community
MYSQL_USER=trader
MYSQL_PASSWORD=change-me-strong

# JWT — sinh bằng: node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
JWT_ACCESS_SECRET=<48-bytes-base64>
JWT_REFRESH_SECRET=<48-bytes-base64>

# URL chính của site (dùng cho CORS, email link, cert link)
APP_URL=https://courses.example.com
CORS_ORIGINS=https://courses.example.com
COOKIE_SECURE=true
COOKIE_DOMAIN=.example.com

# SMTP — bỏ trống để dùng console fallback
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<api-key>
SMTP_FROM=Trader Community <noreply@example.com>

# Sentry — tùy chọn
SENTRY_DSN=

# Frontend port host expose (mặc định 80)
FRONTEND_PORT=80

# Backup
BACKUP_KEEP_DAYS=14
```

### Bước 2: build & up

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Backend container tự động chạy `prisma migrate deploy` khi khởi động → schema luôn match code.

### Bước 3: seed admin (1 lần)

```bash
docker compose -f docker-compose.prod.yml exec backend node -e "require('./dist/seed-runner')()"
```

Hoặc copy `prisma/seed.ts` rồi:

```bash
docker compose -f docker-compose.prod.yml exec backend npx prisma db seed
```

Sau khi đăng nhập lần đầu admin/Admin@123, hệ thống bắt buộc đổi mật khẩu.

### Bước 4: HTTPS

Đặt nginx/Caddy reverse proxy trước `frontend` container (port 80) hoặc thay nginx của frontend bằng image có cert Let's Encrypt. Nhớ set `COOKIE_SECURE=true` để refresh token nhận `Secure` flag.

---

## Backup & restore

### Backup tự động trong compose

Service `backup` chạy mỗi 24h:

```bash
docker compose -f docker-compose.prod.yml logs backup
```

Files lưu trong volume `backup_data`. Inspect:

```bash
docker volume inspect trader_community_backup_data
```

### Backup thủ công

```bash
# Trên host (cần mysqldump)
MYSQL_PASSWORD=xxx MYSQL_DB=trader_community ./scripts/backup.sh
```

### Restore

```bash
MYSQL_PASSWORD=xxx ./scripts/restore.sh ./backups/trader_community-20260524-023000.sql.gz
```

Hoặc trong container:

```bash
docker compose -f docker-compose.prod.yml exec backup \
  /usr/local/bin/restore.sh /backups/trader_community-YYYYMMDD-HHMMSS.sql.gz
```

### Cron trên VPS (không dùng docker)

```cron
30 2 * * * MYSQL_PASSWORD=xxx /opt/trader-community/scripts/backup.sh >> /var/log/trader-backup.log 2>&1
```

---

## Monitoring & operations

### Health endpoints

- `GET /api/health` — liveness (process up)
- `GET /api/health/live` — alias
- `GET /api/health/ready` — readiness, ping DB. Trả 503 khi DB không reachable

Dùng cho load balancer / k8s probes.

### Logs

Backend log JSON (`pino`) khi `NODE_ENV=production`, prettified khi dev. Mỗi request có `X-Request-Id` để correlate.

```bash
docker compose -f docker-compose.prod.yml logs -f backend | jq .
```

### Sentry

Set `SENTRY_DSN` trong `.env` rồi `npm install @sentry/node` trong backend image (hoặc thêm vào package.json). SDK load lazy — không cài thì app vẫn chạy bình thường.

---

## CI/CD

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) chạy trên push/PR:

1. **Backend**: spin up MySQL service → migrate → typecheck → vitest (unit + integration) → build
2. **Frontend**: typecheck → vitest → build
3. **Docker** (chỉ trên `main`): build cả 2 image với GHA cache

Dependabot ([`.github/dependabot.yml`](.github/dependabot.yml)) cập nhật npm + docker + actions hàng tuần/tháng.

---

## Cấu trúc thư mục

```
trader-community/
├── backend/                          # Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma             # User/Course/Video/Enrollment/Certificate/Category...
│   │   ├── migrations/               # Áp dụng tự động khi container boot
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/env.ts             # zod-validated env
│   │   ├── controllers/              # Thin HTTP handlers
│   │   ├── services/                 # Business logic (auth/token/user/course/...)
│   │   ├── routes/                   # Express routers
│   │   ├── middlewares/              # auth, validate, rateLimit, errorHandler, requestId, upload
│   │   ├── utils/                    # logger, prisma, errors, response, swagger, sentry
│   │   ├── validations/              # zod schemas
│   │   └── index.ts                  # bootstrap
│   ├── tests/
│   │   ├── helpers/                  # createTestApp, resetDb, createAdmin/Student
│   │   └── integration/              # supertest specs
│   ├── Dockerfile                    # Multi-stage (build → slim alpine runner)
│   └── package.json
│
├── frontend/                         # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/{user,admin}/       # Routes
│   │   ├── components/               # Shared UI (admin/, common/, layout/, ui/)
│   │   ├── contexts/AuthContext.tsx  # in-mem access token + cookie-based refresh
│   │   ├── services/api.ts           # axios with auto-refresh interceptor
│   │   ├── hooks/                    # useDebounced, ...
│   │   └── utils/                    # errorMessage, ...
│   ├── Dockerfile                    # Multi-stage (vite build → nginx)
│   └── nginx.conf                    # SPA + /api proxy
│
├── scripts/
│   ├── backup.sh                     # mysqldump + gzip + rotate
│   └── restore.sh
├── docker-compose.prod.yml           # mysql + backend + frontend + backup
├── .github/
│   ├── workflows/ci.yml              # CI pipeline
│   └── dependabot.yml
├── .prettierrc.json
└── README.md
```

---

## API tóm tắt

### Public (no auth)
- `GET  /api/courses?categoryId=&search=&page=&pageSize=` — danh sách + filter
- `GET  /api/courses/:id` — chi tiết khóa học (preview videos trả về `isFreePreview: true`)
- `GET  /api/videos/:id` — chỉ truy cập được nếu video là preview hoặc user đã login
- `GET  /api/categories` — list categories
- `GET  /api/settings` — public settings (Zalo phone, site name…)
- `GET  /api/settings/zalo-qr.png` — server-rendered QR
- `GET  /api/certificates/:code.pdf` — download chứng chỉ PDF
- `GET  /api/certificates/verify/:code` — verify

### User (Bearer access token)
- `POST /api/auth/login` (rate-limited) — `{ accessToken, user }` + Set-Cookie refresh
- `POST /api/auth/refresh` — rotate refresh, return new access
- `POST /api/auth/logout` — revoke refresh
- `GET  /api/auth/me`
- `POST /api/auth/change-password`
- `POST /api/auth/2fa/setup` | `/2fa/activate` | `/2fa/disable`
- `GET  /api/courses/me/list` — my courses với progress + certificate
- `POST /api/videos/:id/progress` — save watch position/seconds, mark completed
- `GET  /api/certificates/mine`

### Admin (requires `role: admin`)
- Users: `GET /api/admin/users` (pagination/search/filter) `POST/PUT/DELETE`, `POST /users/bulk/{toggle,delete}`, `GET /users/export.csv`
- Courses: CRUD + `PUT /:id/toggle-active`
- Videos: CRUD + `PUT /reorder` + `POST /courses/:id/videos`
- Enrollments: CRUD (admin gán user → course với expiresAt)
- Categories: CRUD
- Settings: `GET /settings`, `PUT /settings` (whitelist key)
- Dashboard: `/dashboard/overview`, `/dashboard/timeseries?days=`, `/dashboard/top-courses`
- Uploads: `POST /uploads/thumbnail` (multipart, resize → webp)

Full Swagger: `/api-docs` khi server chạy.

---

## Tài khoản mặc định

```
admin / Admin@123    (mustChangePassword=true → đổi ngay khi đăng nhập lần đầu)
```

---

## Troubleshooting

- **CORS bị chặn** → kiểm tra `CORS_ORIGINS` có chứa đúng origin của frontend (`https://courses.example.com`, không có trailing slash)
- **Cookie không lưu** trên Safari → đảm bảo `COOKIE_SECURE=true` và HTTPS đang hoạt động
- **`prisma migrate deploy` báo dirty** → restore từ backup hoặc xóa table `_prisma_migrations` rồi `migrate resolve --applied`
- **Email không gửi** → kiểm tra logs `[email:console]` (fallback) và `SMTP_*` env
- **Login `LOCKED`** → user nhập sai > 10 lần trong 60 phút. Reset trong MySQL:
  ```sql
  UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE username = 'x';
  ```
