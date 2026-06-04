# Triển khai (Deployment)

Hướng dẫn đưa Trader Community lên môi trường production: cách build từng ứng dụng, các biến môi trường quan trọng, triển khai bằng Docker Compose (`docker-compose.prod.yml`), cách phục vụ frontend/admin tĩnh sau reverse proxy, và checklist bảo mật bắt buộc trước khi go-live.

> Tài liệu này giả định bạn đã chạy được hệ thống ở môi trường phát triển. Nếu chưa, hãy xem [Cài đặt & Chạy dự án](02-cai-dat-va-chay.md) trước. Về cấu trúc backend (middleware, CORS, health check…), xem [Kiến trúc Backend](03-kien-truc-backend.md).

---

## 1. Tổng quan kiến trúc triển khai

Hệ thống gồm 3 ứng dụng được build độc lập:

| Ứng dụng | Loại artefact | Cách phục vụ ở production |
|----------|---------------|---------------------------|
| `backend/` | Node.js server (`dist/index.js`) | Tiến trình Node lắng nghe cổng `5000` |
| `frontend/` | SPA tĩnh (thư mục `dist/`) | nginx phục vụ file tĩnh + reverse proxy `/api` → backend |
| `adminDashboard/` | SPA tĩnh (thư mục `dist/`) | nginx phục vụ file tĩnh + reverse proxy `/api` → backend |

Sơ đồ luồng request ở production (theo `docker-compose.prod.yml` + `frontend/nginx.conf`):

```mermaid
flowchart LR
  U[Trình duyệt] -->|HTTPS| N[nginx<br/>frontend service]
  N -->|"/ (SPA fallback)"| S[index.html + assets tĩnh]
  N -->|"/api/* và /uploads/*"| B[backend:5000<br/>Express + Prisma]
  B --> DB[(MySQL 8.4)]
```

Điểm mấu chốt: frontend (nginx) **cùng origin** với API. Vite được build với `VITE_API_URL=""` nên client gọi đường dẫn tương đối `/api/...`, và nginx proxy sang service `backend`. Nhờ đó **không phát sinh request cross-origin** ở production (CORS gần như không cần thiết khi đi cùng origin), cookie `httpOnly` của refresh token cũng hoạt động trơn tru.

---

## 2. Build từng ứng dụng

### 2.1. Backend — biên dịch TypeScript rồi chạy `dist`

Backend dùng `tsc` để biên dịch ra JavaScript trong thư mục `dist/`, sau đó chạy bằng Node thuần.

```bash
cd backend
npm ci                  # cài dependencies đúng theo package-lock
npx prisma generate     # sinh Prisma Client (bắt buộc trước khi build)
npm run build           # = tsc → tạo backend/dist
npx prisma migrate deploy   # áp các migration đã commit lên DB production
npm start               # = node dist/index.js
```

Các script tương ứng trong `backend/package.json`:

```json
{
  "build": "tsc",
  "start": "node dist/index.js",
  "seed": "ts-node prisma/seed.ts"
}
```

Lưu ý quan trọng:

- `prisma generate` phải chạy **trước** `npm run build` (và lại chạy ở image runtime) để Prisma Client khớp với schema. Trên Alpine, Prisma engine cần gói hệ thống `openssl`.
- `prisma migrate deploy` áp các migration đã có sẵn (không tạo migration mới, không hỏi tương tác) — đây là lệnh đúng cho production. Image backend tự chạy lệnh này khi khởi động (xem mục 4).
- `npm start` chỉ chạy mã đã biên dịch trong `dist/`; **không** dùng `ts-node-dev` (đó là script `dev`).

### 2.2. Frontend & Admin — build SPA tĩnh bằng Vite

Cả `frontend/` và `adminDashboard/` dùng chung quy trình. Lệnh build (`package.json`):

```json
{ "build": "tsc -b && vite build" }
```

```bash
cd frontend          # hoặc: cd adminDashboard
npm ci
npm run build        # type-check (tsc -b) rồi vite build → tạo thư mục dist/
```

Kết quả là thư mục `dist/` chứa `index.html` + các asset đã được băm tên (hashed) — hoàn toàn tĩnh, có thể phục vụ bởi bất kỳ web server nào (nginx, Apache, CDN…).

**Cấu hình API endpoint khi build**: cả hai app đọc biến `VITE_API_URL` ở thời điểm build (baked-in). Trong Dockerfile của frontend, mặc định là chuỗi rỗng để client gọi cùng origin:

```dockerfile
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build
```

- Nếu phục vụ SPA cùng origin với reverse proxy `/api` (khuyến nghị) → để `VITE_API_URL=""`.
- Nếu API nằm ở domain riêng (ví dụ `https://api.example.com`) → truyền `VITE_API_URL=https://api.example.com` lúc build và mở CORS tương ứng (xem mục 3).

---

## 3. Biến môi trường production cần chú ý

Backend đọc cấu hình từ biến môi trường (mẫu đầy đủ ở `backend/.env.example`). Khi lên production, đặc biệt lưu ý các biến sau:

| Biến | Giá trị production | Lý do |
|------|--------------------|-------|
| `NODE_ENV` | `production` | Bật CSP chặt trong helmet, tắt log pretty, tối ưu hiệu năng. Compose đã set sẵn. |
| `JWT_ACCESS_SECRET` | chuỗi ngẫu nhiên ≥ 32 ký tự | Ký access token. **Bắt buộc đổi** khỏi giá trị mẫu. |
| `JWT_REFRESH_SECRET` | chuỗi ngẫu nhiên ≥ 32 ký tự, **khác** access secret | Ký refresh token. |
| `COOKIE_SECURE` | `true` (khi chạy HTTPS) | Cookie refresh token chỉ gửi qua HTTPS. Để `false` sẽ rò cookie trên HTTP. |
| `COOKIE_DOMAIN` | domain của bạn hoặc để trống | Phạm vi cookie. Để trống nếu cùng host. |
| `CORS_ORIGINS` | đúng domain frontend/admin, phân cách bằng dấu phẩy | Whitelist origin. **Không** để `localhost` ở production. |
| `DATABASE_URL` | `mysql://user:pass@host:3306/db` | Kết nối MySQL. Trong compose được dựng tự động từ `MYSQL_*`. |
| `APP_URL` | URL công khai (ví dụ `https://your.domain`) | Dùng trong link email và **link xác thực chứng chỉ** (trang `/verify/:code`). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_SECURE` / `SMTP_FROM` | thông tin SMTP thật | Gửi email thật. **Bỏ trống → hệ thống fallback ghi email ra console log** (không gửi đi). |
| `BCRYPT_ROUNDS` | `12` (mặc định) | Độ mạnh băm mật khẩu. |
| `LOGIN_RATE_LIMIT_*`, `LOGIN_LOCKOUT_*`, `SENSITIVE_RATE_LIMIT_*` | giữ mặc định hoặc siết chặt hơn | Chống brute-force đăng nhập & lạm dụng hành động nhạy cảm. |
| `LOG_LEVEL` | `info` (mặc định) | Mức log của pino. |
| `SENTRY_DSN` | tùy chọn | Báo lỗi tập trung; để trống nếu không dùng. |

### Sinh secret JWT đủ mạnh

`backend/.env.example` gợi ý lệnh sinh khóa ngẫu nhiên:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Chạy 2 lần để lấy 2 giá trị khác nhau cho `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET`.

### CORS — cách backend áp dụng

Theo `backend/src/index.ts`, origin được kiểm tra theo whitelist `CORS_ORIGINS`; request không có header `Origin` (cùng origin) luôn được cho qua, `credentials: true` để gửi/nhận cookie:

```ts
cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (corsOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
})
```

Khi đặt SPA cùng origin với `/api` (kiến trúc mặc định trong compose), hầu hết request là same-origin nên `CORS_ORIGINS` chủ yếu cần cho các công cụ/clients gọi chéo domain.

---

## 4. Triển khai bằng Docker Compose

File `docker-compose.prod.yml` ở thư mục gốc dự án định nghĩa **4 service**: `mysql`, `backend`, `frontend`, `backup`.

> Lưu ý: stack production chuẩn build và phục vụ **frontend (web học viên)**. `adminDashboard/` có Dockerfile riêng (giống hệt frontend) nhưng **không** nằm trong file compose này; muốn lên production cùng lúc, bạn thêm một service tương tự service `frontend` (xem mục 4.5).

### 4.1. Lệnh khởi chạy

```bash
# Tại thư mục gốc dự án (nơi có docker-compose.prod.yml)
docker compose -f docker-compose.prod.yml up -d --build
```

Trước khi chạy, tạo file `.env` ở thư mục gốc với các biến mà compose tham chiếu (xem comment đầu file `docker-compose.prod.yml`):

```bash
MYSQL_ROOT_PASSWORD=...
MYSQL_DATABASE=trader_community
MYSQL_USER=...
MYSQL_PASSWORD=...
JWT_ACCESS_SECRET=...        # 32+ ký tự
JWT_REFRESH_SECRET=...       # 32+ ký tự, khác cái trên
CORS_ORIGINS=https://your.domain
APP_URL=https://your.domain
COOKIE_SECURE=true
# SMTP (tùy chọn — để trống thì email ghi ra console)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
# SENTRY_DSN=                # tùy chọn
```

### 4.2. Mô tả chi tiết từng service

#### Service `mysql`

| Thuộc tính | Giá trị |
|-----------|---------|
| `image` | `mysql:8.4` |
| `restart` | `unless-stopped` |
| `environment` | `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` |
| `command` | `--character-set-server=utf8mb4`, `--collation-server=utf8mb4_unicode_ci` (hỗ trợ tiếng Việt đầy đủ) |
| `volumes` | `mysql_data:/var/lib/mysql` (dữ liệu DB tồn tại qua các lần redeploy) |
| `healthcheck` | `mysqladmin ping` mỗi 10s, timeout 5s, 10 lần thử, chờ khởi động 30s |
| Cổng host | **Không** export ra host — chỉ backend truy cập qua mạng nội bộ Docker |

#### Service `backend`

| Thuộc tính | Giá trị |
|-----------|---------|
| `build.context` | `./backend` (dùng `backend/Dockerfile`) |
| `restart` | `unless-stopped` |
| `depends_on` | `mysql` với `condition: service_healthy` (chỉ start khi DB đã sẵn sàng) |
| `environment` | `NODE_ENV=production`, `PORT=5000`, `DATABASE_URL` (dựng từ `MYSQL_*` trỏ tới host `mysql:3306`), các secret JWT, `CORS_ORIGINS`, `COOKIE_SECURE` (mặc định `true`), `APP_URL`, cấu hình rate-limit/lockout, SMTP, `SENTRY_DSN`… |
| `volumes` | `uploads_data:/app/uploads` (giữ file người dùng tải lên: tài liệu PDF/Word, thumbnail) |
| Cổng host | **Không** export — nginx (service `frontend`) proxy tới |

`backend/Dockerfile` là multi-stage build (`node:20-alpine`):

- **Stage build**: cài đủ dependency (gồm dev), `prisma generate`, `npm run build` → ra `dist/`.
- **Stage runner**: image gọn, cài `openssl` + `tini`, chỉ cài dependency production (`npm ci --omit=dev`), copy `dist/` và `prisma/` sang. Chạy dưới user `node` (không phải root).
- `HEALTHCHECK` gọi `GET /api/health/live`.
- Lệnh khởi động: `npx prisma migrate deploy && node dist/index.js` — **tự áp migration rồi mới start server**. `tini` làm PID 1 để SIGTERM tới được Node (graceful shutdown).

#### Service `frontend`

| Thuộc tính | Giá trị |
|-----------|---------|
| `build.context` | `./frontend` (dùng `frontend/Dockerfile`) |
| `build.args.VITE_API_URL` | `""` (cùng origin → gọi `/api` tương đối) |
| `restart` | `unless-stopped` |
| `depends_on` | `backend` |
| `ports` | `${FRONTEND_PORT:-80}:80` (mặc định map cổng 80 host → 80 container) |

`frontend/Dockerfile` cũng multi-stage: build SPA bằng `node:20-alpine` rồi copy `dist/` vào image `nginx:1.27-alpine`, nạp cấu hình `frontend/nginx.conf`. `HEALTHCHECK` gọi `GET /`.

#### Service `backup`

Container phụ chạy `mysqldump` định kỳ:

| Thuộc tính | Giá trị |
|-----------|---------|
| `image` | `mysql:8.4` |
| `depends_on` | `mysql` (service_healthy) |
| `environment` | `MYSQL_HOST=mysql`, `MYSQL_PORT=3306`, `MYSQL_USER=root`, `MYSQL_PASSWORD=${MYSQL_ROOT_PASSWORD}`, `MYSQL_DB`, `BACKUP_DIR=/backups`, `KEEP_DAYS=${BACKUP_KEEP_DAYS:-7}` |
| `volumes` | `./scripts/backup.sh` & `./scripts/restore.sh` (mount read-only), `backup_data:/backups` |
| Cơ chế | Vòng lặp `backup.sh` rồi `sleep 86400` (~mỗi 24 giờ). |

`scripts/backup.sh` dump DB ra file `.sql.gz` (ghi tmp rồi đổi tên nguyên tử), xoay vòng giữ lại `KEEP_DAYS` ngày gần nhất, và dùng credentials file tạm để mật khẩu không lộ trong `ps`. Khôi phục bằng `scripts/restore.sh <dump.sql.gz>`.

> File compose ghi chú: với production thực sự nên dùng cron của host hoặc scheduler có quản lý thay cho vòng lặp `sleep`.

### 4.3. Volumes

```yaml
volumes:
  mysql_data:     # dữ liệu MySQL
  uploads_data:   # file người dùng upload (tài liệu, thumbnail)
  backup_data:    # các bản dump .sql.gz
```

### 4.4. Thứ tự phụ thuộc (`depends_on`)

```
mysql (healthy) ──▶ backend ──▶ frontend
mysql (healthy) ──▶ backup
```

backend chỉ start sau khi `mysql` báo healthy; frontend start sau backend; backup chạy độc lập sau khi DB sẵn sàng.

### 4.5. (Tùy chọn) Thêm Admin Dashboard vào compose

`adminDashboard/` build y hệt frontend. Để phục vụ admin trên một cổng khác, thêm một service tương tự:

```yaml
  admin:
    build:
      context: ./adminDashboard
      args:
        VITE_API_URL: ""
    restart: unless-stopped
    depends_on:
      - backend
    ports:
      - "${ADMIN_PORT:-8080}:80"
```

`adminDashboard/nginx.conf` đã có sẵn cấu hình proxy `/api` → `backend:5000` giống frontend, nên service này hoạt động ngay khi cùng mạng Docker với backend.

---

## 5. Phục vụ frontend/admin tĩnh + reverse proxy `/api`

nginx trong image frontend/admin vừa phục vụ SPA tĩnh, vừa proxy API. Trích cấu hình `frontend/nginx.conf` (admin giống hệt):

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # Header bảo mật (phòng thủ nhiều lớp — backend cũng set helmet)
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # API + uploads → service backend (Docker DNS phân giải "backend")
    location /api/ {
        proxy_pass http://backend:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
        proxy_buffering off;   # tắt buffer cho stream (export CSV, PDF)
    }

    location /uploads/ {
        proxy_pass http://backend:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # SPA fallback — mọi route khác trả index.html
    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
```

Điểm cần nắm:

- **SPA fallback** (`try_files ... /index.html`) giúp các route client-side của React Router (ví dụ `/verify/:code`, `/courses/:slug`) không bị nginx trả 404 khi reload trang.
- Asset đã băm tên (js/css/font/ảnh/video) được cache 30 ngày; `index.html` luôn `no-cache` để cập nhật ngay sau mỗi lần deploy.
- nginx forward `X-Forwarded-Proto` để backend (đã set `app.set("trust proxy", 1)`) nhận diện HTTPS chính xác cho cookie `secure`.
- `/uploads/` được proxy tới backend vì file người dùng tải lên (tài liệu PDF/Word bài học, thumbnail) được Express phục vụ tĩnh từ `/app/uploads`.

### TLS/HTTPS

Image này lắng nghe HTTP cổng 80. Để có HTTPS ở production, đặt một lớp TLS phía trước (khuyến nghị):

- Một reverse proxy/terminator TLS bên ngoài (ví dụ Caddy, Traefik, hoặc nginx khác với Let's Encrypt) đứng trước service `frontend`, hoặc
- TLS tại load balancer của nhà cung cấp cloud.

Khi đó nhớ: bật `COOKIE_SECURE=true`, `APP_URL=https://...`, và đảm bảo header `X-Forwarded-Proto: https` được chuyển tiếp tới backend.

### Health check để giám sát / load balancer

Backend cung cấp (xem `backend/src/controllers/healthController.ts`):

| Endpoint | Ý nghĩa |
|----------|---------|
| `GET /api/health` / `GET /api/health/live` | Liveness — tiến trình còn sống (trả `status: alive`, uptime). |
| `GET /api/health/ready` | Readiness — kiểm tra kết nối DB bằng `SELECT 1`; trả `200` nếu OK, `503` nếu DB lỗi. |

Dùng `/api/health/ready` cho load balancer/k8s readiness probe để chỉ định tuyến traffic khi DB đã sẵn sàng.

---

## 6. Checklist bảo mật trước khi lên production

Kiểm tra toàn bộ trước khi go-live:

- [ ] **Đổi toàn bộ secret JWT**: `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET` là 2 chuỗi ngẫu nhiên ≥ 32 ký tự, **khác nhau**, không phải giá trị mẫu `change-me-...`.
- [ ] **`NODE_ENV=production`** để bật CSP chặt của helmet (chỉ bật ở production) và tắt log dạng pretty.
- [ ] **`COOKIE_SECURE=true`** khi chạy HTTPS (mặc định compose đã `true`) — bảo đảm cookie refresh token chỉ truyền qua kênh mã hóa.
- [ ] **Giới hạn `CORS_ORIGINS`** đúng domain thật của frontend/admin; loại bỏ mọi `localhost`.
- [ ] **`APP_URL`** trỏ đúng domain công khai để link email và link xác thực chứng chỉ (`/verify/:code`) chính xác.
- [ ] **Mật khẩu MySQL mạnh**: đặt `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD` đủ phức tạp; không export cổng MySQL ra host (compose đã làm).
- [ ] **Seed tài khoản admin & đổi mật khẩu mặc định**: chạy `npm run seed` tạo admin `admin / Admin@123` với cờ `mustChangePassword=true`. **Đăng nhập lần đầu hệ thống bắt buộc đổi mật khẩu** — phải đổi ngay sang mật khẩu mạnh trước khi mở public.
- [ ] **Cấu hình SMTP thật** nếu cần gửi email (reset mật khẩu…); nếu bỏ trống, email chỉ ghi ra console log (không gửi đi) — chấp nhận được cho demo nhưng không cho production thật.
- [ ] **Bật 2FA (TOTP)** cho tài khoản admin để tăng bảo vệ.
- [ ] **Áp migration** bằng `prisma migrate deploy` (image backend tự chạy khi start) — không dùng `migrate dev` ở production.
- [ ] **Kích hoạt sao lưu**: service `backup` chạy, hoặc thiết lập cron của host với `scripts/backup.sh`; kiểm thử quy trình khôi phục bằng `scripts/restore.sh`.
- [ ] **Đặt TLS/HTTPS** phía trước (terminator TLS), forward `X-Forwarded-Proto`.
- [ ] **(Tùy chọn) `SENTRY_DSN`** để theo dõi lỗi production.

> Để seed dữ liệu lần đầu trong container backend (tài khoản admin + khóa học mẫu):
> ```bash
> docker compose -f docker-compose.prod.yml exec backend npx ts-node prisma/seed.ts
> ```
> Lưu ý: image runtime chỉ cài dependency production và mã đã biên dịch; nếu thiếu `ts-node` ở runtime, hãy chạy seed một lần từ máy có mã nguồn (`npm run seed`) trỏ `DATABASE_URL` vào DB production, hoặc seed thủ công tài khoản admin.

---

⬅️ [Kiến trúc Backend](03-kien-truc-backend.md) · [Cài đặt & Chạy dự án](02-cai-dat-va-chay.md) ➡️
