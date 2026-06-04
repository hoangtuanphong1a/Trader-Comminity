# Kiến trúc Frontend (Web học viên)

Tài liệu mô tả kiến trúc ứng dụng web dành cho **học viên** (`frontend/`): stack công nghệ, cấu trúc thư mục, hệ thống định tuyến công khai/bảo vệ, quản lý phiên đăng nhập (AuthContext), API client axios, hệ thống giao diện sáng/tối và các tính năng người dùng nổi bật.

> Ứng dụng quản trị được mô tả riêng tại [Kiến trúc Admin Dashboard](05-kien-truc-admin.md). Các luồng nghiệp vụ xuyên suốt (đăng nhập, học bài, cấp chứng chỉ) xem [Luồng nghiệp vụ](08-luong-nghiep-vu.md).

---

## 1. Tổng quan stack & cấu trúc thư mục

### 1.1. Stack công nghệ

Web học viên là một **SPA (Single Page Application)** chạy ở cổng `5173`, build bằng Vite.

| Hạng mục | Lựa chọn |
|---|---|
| Build tool | Vite 5 (`vite.config.ts`) |
| Ngôn ngữ | TypeScript 5 |
| UI framework | React 18 (`React.StrictMode`) |
| Styling | TailwindCSS 3 + CSS-variable tokens (theme sáng/tối) |
| Định tuyến | react-router-dom 6 (`BrowserRouter`) |
| Gọi API | axios 1 (instance riêng, có interceptor) |
| Form & validate | react-hook-form 7 + zod 4 (`@hookform/resolvers`) |
| Nội dung Markdown | react-markdown 10 + remark-gfm 4 |
| Trình phát video | react-player 2 |
| Toast/thông báo | sonner 2 (`<Toaster>` đồng bộ theme) |
| Icon | lucide-react |
| Kéo-thả | @dnd-kit (core/sortable/utilities) |
| Ngôn ngữ giao diện | **Tiếng Việt duy nhất** (đã bỏ song ngữ) |

Scripts npm (`frontend/package.json`):

```bash
npm run dev        # vite — dev server cổng 5173
npm run build      # tsc -b && vite build — type-check rồi build production
npm run preview    # vite preview — chạy thử bản build
npm run typecheck  # tsc -b --noEmit
npm run test       # vitest run
```

Điểm vào (`frontend/src/main.tsx`) mount component `App` vào `#root` bên trong `React.StrictMode`.

### 1.2. Proxy dev (Vite)

Để tránh cấu hình CORS khi phát triển, dev server proxy các request `/api` và `/uploads` về backend cổng `5000` (`frontend/vite.config.ts`):

```ts
server: {
  port: 5173,
  proxy: {
    "/api":     { target: "http://localhost:5000", changeOrigin: true },
    "/uploads": { target: "http://localhost:5000", changeOrigin: true },
  },
}
```

Nhờ vậy axios chỉ cần `baseURL: "/api"` (đường dẫn tương đối), và URL PDF chứng chỉ `/api/certificates/:code.pdf` mở thẳng trên trình duyệt cũng đi qua proxy.

### 1.3. Cấu trúc thư mục `frontend/src`

```text
frontend/src
├── main.tsx                  # Điểm vào — mount <App/>
├── App.tsx                   # Provider tree + bảng định tuyến (AppRoutes)
├── index.css                 # @tailwind + CSS-var tokens dark/light
├── assets/                   # Tài nguyên tĩnh
├── contexts/
│   ├── AuthContext.tsx       # Phiên đăng nhập (user, login, logout, reloadUser)
│   └── ThemeContext.tsx      # Giao diện sáng/tối (theme, toggleTheme)
├── services/
│   ├── api.ts                # Instance axios + interceptor (envelope, refresh)
│   ├── account.ts            # Hồ sơ, đổi mật khẩu, 2FA, avatar
│   └── certificates.ts       # listMine / verify / pdfUrl
├── types/
│   └── index.ts              # Kiểu dữ liệu dùng chung (User, Course, Video…)
├── hooks/
│   └── useDebounced.ts       # Hook debounce (dùng cho ô tìm kiếm)
├── utils/
│   └── errorMessage.ts       # Trích message lỗi từ response API
├── pages/
│   ├── NotFoundPage.tsx      # Trang 404
│   ├── public/               # Trang công khai (marketing + xác thực chứng chỉ)
│   │   ├── CoursesPage.tsx
│   │   ├── CommunityPage.tsx
│   │   ├── AboutPage.tsx
│   │   ├── TestimonialsPage.tsx
│   │   ├── BlogPage.tsx
│   │   ├── ContactPage.tsx
│   │   ├── EnterprisePage.tsx
│   │   └── VerifyCertificatePage.tsx
│   └── user/                 # Trang học viên (đăng nhập + khu học tập)
│       ├── HomePage.tsx
│       ├── LoginPage.tsx
│       ├── DashboardPage.tsx
│       ├── CourseDetailPage.tsx
│       ├── VideoWatchPage.tsx
│       ├── AccountPage.tsx
│       └── CertificatesPage.tsx
└── components/
    ├── layout/               # Khung trang: Header, PublicNav, PublicLayout, SiteFooter
    ├── ui/                   # Nguyên tố UI: Logo, ThemeToggle, Reveal, Skeleton, SectionRail
    ├── common/               # Khối dùng chung: LessonContent, VideoPlayer, ErrorBoundary,
    │                         #   ConfirmDialog, PromptDialog, ZaloQRModal
    └── account/              # Thành phần trang tài khoản: ProfileForm, ChangePasswordForm,
                              #   TwoFactorPanel, AvatarUploader
```

Phân tầng rõ ràng: `pages/public` cho khách vãng lai, `pages/user` cho học viên; `components/layout` cung cấp hai khung trang khác nhau (xem mục [Định tuyến](#2-định-tuyến)).

### 1.4. Cây Provider (`frontend/src/App.tsx`)

Toàn bộ ứng dụng được bọc bởi các provider theo thứ tự:

```tsx
<ErrorBoundary>
  <ThemeProvider>
    <BrowserRouter>
      <AuthProvider>
        <ThemedToaster />   {/* Toaster của sonner, theme đồng bộ */}
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
</ErrorBoundary>
```

- `ErrorBoundary` (`components/common/ErrorBoundary.tsx`) bắt lỗi render toàn cục.
- `ThemeProvider` đặt ngoài cùng để theme áp dụng kể cả màn hình lỗi.
- `AuthProvider` cần nằm trong `BrowserRouter` vì xử lý điều hướng phụ thuộc trạng thái đăng nhập.

---

## 2. Định tuyến

Toàn bộ bảng route nằm trong component `AppRoutes` (`frontend/src/App.tsx`). Có **hai khung trang (layout)** và **hai cấp truy cập**:

- **Route công khai**: ai cũng vào được. Phần lớn dùng khung `PublicLayout` (nav cố định + footer + modal Zalo dùng chung).
- **Route bảo vệ**: bọc bởi `ProtectedRoute`, yêu cầu đã đăng nhập; dùng khung `WithHeader` (chỉ thêm `Header` của khu học viên).

### 2.1. Bảng route → trang

| Đường dẫn | Component | Khung | Quyền truy cập | Ghi chú |
|---|---|---|---|---|
| `/` | `HomePage` | `WithHeader` nếu đã đăng nhập | Công khai | Landing; có `Header` khi đã đăng nhập |
| `/courses/:id` | `CourseDetailPage` | `WithHeader` nếu đã đăng nhập | Công khai | Chi tiết khóa học |
| `/khoa-hoc` | `CoursesPage` | `PublicLayout` | Công khai | Trang khóa học (tìm kiếm + lọc danh mục) |
| `/cong-dong` | `CommunityPage` | `PublicLayout` | Công khai | Marketing — cộng đồng |
| `/ve-chung-toi` | `AboutPage` | `PublicLayout` | Công khai | Marketing — giới thiệu |
| `/loi-chung-thuc` | `TestimonialsPage` | `PublicLayout` | Công khai | Marketing — lời chứng thực |
| `/blog` | `BlogPage` | `PublicLayout` | Công khai | Marketing — blog |
| `/lien-he` | `ContactPage` | `PublicLayout` | Công khai | Marketing — liên hệ |
| `/dich-vu` | `EnterprisePage` | `PublicLayout` | Công khai | Marketing — dịch vụ doanh nghiệp |
| `/verify` | `VerifyCertificatePage` | `PublicLayout` | Công khai | Nhập mã xác thực chứng chỉ |
| `/verify/:code` | `VerifyCertificatePage` | `PublicLayout` | Công khai | Xác thực theo mã trên URL |
| `/login` | `LoginPage` | — | Công khai | Đã đăng nhập sẽ bị `Navigate` về `/dashboard` |
| `/videos/:id` | `VideoWatchPage` | `WithHeader` nếu đã đăng nhập | Công khai* | Bài học; backend khóa bài không phải preview |
| `/dashboard` | `DashboardPage` | `WithHeader` | **Bảo vệ** | Khóa học của tôi |
| `/tai-khoan` | `AccountPage` | `WithHeader` | **Bảo vệ** | Hồ sơ, mật khẩu, 2FA |
| `/chung-chi` | `CertificatesPage` | `WithHeader` | **Bảo vệ** | Chứng chỉ của tôi |
| `*` | `NotFoundPage` | — | Công khai | Trang 404 |

> *Route `/videos/:id` mở được mà không cần đăng nhập để phục vụ **bài học xem thử miễn phí** (`isFreePreview`). Việc chặn nội dung không phải preview do **backend** đảm bảo, frontend chỉ hiển thị nút "Đăng nhập để học tiếp" khi cần.

### 2.2. `ProtectedRoute`

Cổng chặn các route bảo vệ:

```tsx
function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;       // chờ khôi phục phiên
  if (!user)     return <Navigate to="/login" replace />;
  return <>{children}</>;
}
```

- Trong lúc `AuthContext` đang thử khôi phục phiên (silent refresh), hiển thị spinner toàn trang thay vì đẩy thẳng về `/login` (tránh "nháy" trang đăng nhập với người đã có phiên).
- Việc bắt buộc đổi mật khẩu lần đầu (`mustChangePassword`) **không** ép buộc ở phía học viên — đổi mật khẩu là tự nguyện trong trang `/tai-khoan` (theo chú thích trong code).

### 2.3. Hai khung trang

- `WithHeader` (`App.tsx`): chỉ chèn `Header` (thanh nav khu học viên) lên trên nội dung. Dùng cho trang đã đăng nhập.
- `PublicLayout` (`components/layout/PublicLayout.tsx`): khung marketing gồm `PublicNav` (cố định, đổi nền khi cuộn), `<Outlet/>`, `SiteFooter` và một instance `ZaloQRModal` dùng chung. Mỗi trang con đọc hàm `openZalo` qua `useOutletContext` để mở modal đăng ký qua Zalo:

```tsx
<Outlet context={{ openZalo } satisfies PublicOutletContext} />
```

`Header` (`components/layout/Header.tsx`) tự ẩn (`return null`) khi chưa đăng nhập, gồm các liên kết: *Khóa học của tôi* (`/dashboard`), *Tất cả khóa học* (`/`), *Chứng chỉ* (`/chung-chi`), avatar → *Tài khoản* (`/tai-khoan`), `ThemeToggle` và nút *Thoát*.

---

## 3. Quản lý phiên — `AuthContext`

`frontend/src/contexts/AuthContext.tsx` là nguồn chân lý duy nhất về trạng thái đăng nhập. Hook `useAuth()` trả về:

```ts
interface AuthContextType {
  user: User | null;
  login: (username, password, twoFactorCode?) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
  isLoading: boolean;
  twoFactorRequired: boolean;
}
```

### 3.1. Mô hình lưu token

- **Access token** lưu **trong bộ nhớ (in-memory)** ở module `services/api.ts` qua `setAccessToken`/`getAccessToken` — không lưu localStorage, giảm rủi ro XSS.
- **Refresh token** nằm trong **cookie httpOnly** do backend đặt, JavaScript không đọc được; mọi request gửi kèm cookie nhờ `withCredentials: true`.

### 3.2. Khôi phục phiên khi tải trang (silent refresh)

Khi `AuthProvider` mount, nó gọi `POST /auth/refresh` (cookie-based). Nếu nhận được access token mới thì set vào bộ nhớ rồi gọi `GET /auth/me` để lấy hồ sơ:

```tsx
useEffect(() => {
  (async () => {
    try {
      const res = await api.post<{ accessToken: string }>("/auth/refresh");
      const token = res.data?.accessToken;
      if (token) {
        setAccessToken(token);
        const me = await api.get<User>("/auth/me");
        setUser(me.data);
      }
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);   // mở khóa ProtectedRoute
    }
  })();
}, [clearSession]);
```

Cờ `isLoading` đảm bảo các route bảo vệ chờ kết quả khôi phục trước khi quyết định cho vào hay đẩy về `/login`.

### 3.3. `login`

```tsx
const res = await api.post<LoginResponse>("/auth/login", {
  username, password, twoFactorCode,
});
setAccessToken(res.data.accessToken);
setUser(res.data.user);
```

Nếu backend trả lỗi mã `TWO_FACTOR_REQUIRED`, context bật `twoFactorRequired = true` để `LoginPage` (`pages/user/LoginPage.tsx`) hiển thị ô nhập mã 2FA; lỗi vẫn được ném ra để trang hiển thị thông báo. Sau khi đăng nhập, `LoginPage` điều hướng về `/` (route `/login` cũng tự `Navigate` về `/dashboard` khi đã có `user`).

### 3.4. `logout` & `reloadUser`

- `logout`: gọi `POST /auth/logout` (để backend thu hồi refresh token); dù request thất bại vẫn `clearSession()` để xóa token in-memory và `user`.
- `reloadUser`: gọi lại `GET /auth/me` và cập nhật `user` — dùng sau khi cập nhật hồ sơ, đổi avatar hay bật/tắt 2FA ở trang tài khoản để UI phản ánh dữ liệu mới.

### 3.5. Liên kết với API client khi hết phiên

Khi mount, context đăng ký một **handler thất bại xác thực** vào api client:

```tsx
useEffect(() => {
  setAuthFailureHandler(() => clearSession());
}, [clearSession]);
```

Nếu interceptor của axios thử refresh mà thất bại (mục 4.2), nó gọi `onAuthFailure?.()` → `clearSession()` → `user` về `null` → người dùng được đưa về luồng đăng nhập.

---

## 4. API client axios — `services/api.ts`

Một instance axios dùng chung cho cả ứng dụng (`frontend/src/services/api.ts`):

```ts
const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,   // luôn gửi cookie (refresh token httpOnly)
});
```

### 4.1. Interceptor request — gắn Bearer token

Trước mỗi request, nếu có access token in-memory thì gắn vào header `Authorization`:

```ts
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});
```

### 4.2. Interceptor response — bóc envelope & tự refresh khi 401

Backend trả response theo envelope `{ ok, data }`. Interceptor **tự bóc** `data` để mọi nơi gọi `res.data` là đã nhận dữ liệu thật:

```ts
api.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === "object" && "ok" in body && body.ok === true) {
      response.data = body.data;   // unwrap
    }
    return response;
  },
  async (error) => { /* xử lý 401 → refresh */ },
);
```

Khi gặp **401** trên một request chưa từng retry (và không phải chính endpoint `/auth/refresh` hay `/auth/login`), interceptor:

1. Đánh dấu `original._retried = true` (tránh lặp vô hạn).
2. Gọi `refreshAccessToken()` để lấy access token mới.
3. Nếu thành công: gắn token mới vào header và **gửi lại request gốc** (`api.request(original)`).
4. Nếu thất bại: gọi `onAuthFailure?.()` để `AuthContext` xóa phiên.

`refreshAccessToken` dùng một **promise dùng chung (`refreshPromise`)** để gộp nhiều request 401 đồng thời thành **một** lần gọi `/auth/refresh` duy nhất:

```ts
let refreshPromise: Promise<string | null> | null = null;
async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;   // gộp request đang chờ
  refreshPromise = (async () => {
    try {
      const res = await axios.post("/api/auth/refresh", {}, { withCredentials: true });
      const token = res.data?.data?.accessToken ?? null;
      if (token) setAccessToken(token);
      return token;
    } catch { setAccessToken(null); return null; }
    finally { refreshPromise = null; }
  })();
  return refreshPromise;
}
```

> Lời gọi refresh dùng `axios` gốc (không qua instance `api`) để không kích hoạt lại interceptor response — tránh đệ quy.

### 4.3. Các service bọc sẵn

- `services/account.ts`: `getMe`, `updateProfile`, `uploadAvatar` (multipart/form-data), `changePassword`, `setup2FA`, `activate2FA`, `disable2FA`.
- `services/certificates.ts`: `listMine()` (auth), `verify(code)` (công khai), `pdfUrl(code)` trả URL công khai `/api/certificates/:code.pdf`.

Các service đều `.then((r) => r.data)` — tận dụng việc interceptor đã bóc envelope nên lấy thẳng dữ liệu.

---

## 5. Hệ thống giao diện sáng/tối (theme)

Theme hỗ trợ hai chế độ `"dark"` (mặc định thương hiệu) và `"light"`, đồng bộ qua ba lớp: script no-FOUC trong HTML, `ThemeContext`, và CSS-variable tokens.

### 5.1. CSS-variable tokens (`frontend/src/index.css`)

Màu được khai báo dưới dạng **kênh RGB cách nhau bởi khoảng trắng** để Tailwind dùng cú pháp `rgb(var(--x) / <alpha-value>)`, giữ nguyên mọi modifier opacity (`text-cream/90`, `border-gold-400/15`…). `:root` là theme tối; `:root.light` ghi đè cho theme sáng:

```css
:root {              /* dark — mặc định */
  color-scheme: dark;
  --ink-950: 5 5 4;
  --cream: 244 239 227;
  --gold-400: 225 195 124;
  /* … */
}
:root.light {        /* light — parchment ấm */
  color-scheme: light;
  --ink-950: 243 239 231;
  --cream: 38 33 24;
  --gold-400: 176 146 63;
  /* … */
}
```

Vì màu dùng class semantic (`bg-ink-950`, `text-cream`, `border-gold-400/…`) ánh xạ tới các token này, **chuyển theme chỉ cần đổi class trên `<html>`** — không cần render lại cây component. (Xem ghi chú thương hiệu: dùng class semantic + các màu cố định cocoa/scrim/chalk, không hardcode màu.)

### 5.2. Script no-FOUC (`frontend/index.html`)

Một script nội tuyến chạy **trước first paint** để áp theme đã lưu, tránh hiện tượng "nháy sáng/tối" (FOUC):

```html
<html lang="vi" class="dark">
<script>
  (function () {
    try {
      var t = localStorage.getItem("tc-theme");
      if (t !== "light" && t !== "dark") t = "dark";  // mặc định brand
      var r = document.documentElement;
      r.classList.remove("light", "dark");
      r.classList.add(t);
      r.style.colorScheme = t;
    } catch (e) {}
  })();
</script>
```

### 5.3. `ThemeContext` (`frontend/src/contexts/ThemeContext.tsx`)

Provider đọc theme **đã được script no-FOUC áp lên `<html>`** làm trạng thái khởi tạo (`readInitialTheme`), nên React không "ghi đè" lại theme đúng:

```tsx
function readInitialTheme(): Theme {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}
```

`applyTheme(theme)` đồng bộ đồng thời: class `light`/`dark` trên `<html>`, `style.colorScheme`, thẻ `<meta name="theme-color">` (đổi màu thanh trình duyệt: `#ece7da` sáng / `#050504` tối), và lưu `localStorage["tc-theme"]`. Hook `useTheme()` cung cấp `{ theme, toggleTheme, setTheme }`.

`ThemeToggle` (`components/ui/ThemeToggle.tsx`) là nút bật/tắt: biến thể `"icon"` (nút tròn, dùng ở header/nav) và `"full"` (hàng có nhãn, dùng trong menu mobile). `<Toaster>` của sonner cũng nhận `theme={theme}` (`ThemedToaster` trong `App.tsx`) để toast khớp giao diện.

---

## 6. Tính năng người dùng nổi bật

### 6.1. Tìm kiếm & lọc khóa học

Trang `CoursesPage` (`pages/public/CoursesPage.tsx`):

- Ô tìm kiếm **debounce 350ms** (chỉ gọi API khi ngừng gõ) → gọi `GET /courses?search=…&categoryId=…&pageSize=50`.
- Lọc theo danh mục (`GET /categories`) bằng các "pill"; hiển thị số lượng kết quả và trạng thái rỗng riêng cho từng trường hợp (không có kết quả tìm kiếm vs. danh mục trống).
- Mỗi khóa học là một thẻ liên kết tới `/courses/:id`, hiển thị thumbnail, danh mục và số bài học (`_count.videos`).

### 6.2. Khu học tập của học viên

- `DashboardPage` (`/dashboard`): gọi `GET /courses/me/list`, phân nhóm khóa học thành *Tiếp tục học*, *Khám phá khóa học mới*, *Đã hoàn thành*; mỗi thẻ có **thanh tiến độ** (`completionPercent`) và nút *Tiếp tục* nhảy thẳng tới bài đang dở (`continueVideoId`). Nếu khóa đã có chứng chỉ, thẻ hiện mã và nút tải PDF.
- `CourseDetailPage` (`/courses/:id`): chi tiết khóa + danh sách bài học.

### 6.3. Xem bài học (video & tài liệu)

`VideoWatchPage` (`/videos/:id`) gọi `GET /videos/:id` rồi giao cho `LessonContent` (`components/common/LessonContent.tsx`) render theo `contentType`:

| `contentType` | Cách hiển thị |
|---|---|
| `video` | `VideoPlayer` (react-player); có watermark là `username` chống chia sẻ |
| `pdf` | `<iframe>` xem trực tiếp + nút tải |
| `word` | Thẻ tải file (`.doc/.docx` không xem trực tiếp được) |
| `markdown` | `react-markdown` + `remark-gfm`, các phần tử style sẵn bằng Tailwind |
| `text` | `<pre>` giữ nguyên xuống dòng |

Theo dõi tiến độ:

- Với **video**: lưu tiến độ định kỳ mỗi **15 giây** (`POST /videos/:id/progress` với `lastPosition`, `watchSeconds`, `completed`); chỉ tính thời gian xem hợp lệ (bỏ qua tua > 10s) và khôi phục vị trí xem dở (`startAt`).
- Với **bài không phải video**: đánh dấu hoàn thành bằng **nút thủ công** *"Đánh dấu đã hoàn thành"*.
- Điều hướng *Bài trước / Bài tiếp theo* dựa trên `video.nav`; bài không phải preview yêu cầu đăng nhập (hiện nút *"Đăng nhập để học tiếp"* khóa bằng icon).

### 6.4. Chứng chỉ

- `CertificatesPage` (`/chung-chi`): gọi `listMine()` → danh sách chứng chỉ đã được cấp khi hoàn thành 100% khóa học; mỗi thẻ có nút **Tải PDF** (`/api/certificates/:code.pdf`) và **Xác thực** (`/verify/:code`).
- `VerifyCertificatePage` (`/verify` và `/verify/:code`): trang **công khai** cho phép bất kỳ ai (nhà tuyển dụng…) nhập/kiểm tra mã chứng chỉ qua `GET /certificates/verify/:code`.

### 6.5. Tài khoản & bảo mật

`AccountPage` (`/tai-khoan`) gom các thành phần trong `components/account/`:

- `ProfileForm` — cập nhật họ tên, SĐT, email (`PATCH /auth/me`).
- `AvatarUploader` — tải ảnh đại diện (`POST /auth/avatar`, multipart).
- `ChangePasswordForm` — đổi mật khẩu (`POST /auth/change-password`).
- `TwoFactorPanel` — bật/tắt 2FA TOTP (`setup2FA` hiển thị mã QR → `activate2FA` / `disable2FA`).

Sau các thay đổi này, trang gọi `reloadUser()` để đồng bộ lại `user` trong `AuthContext`.

---

## 7. Liên kết liên quan

- [Kiến trúc Admin Dashboard](05-kien-truc-admin.md) — ứng dụng quản trị (cùng stack + recharts).
- [Tham chiếu API](06-api-reference.md) — chi tiết 64 endpoint.
- [Cơ sở dữ liệu](07-co-so-du-lieu.md) — 12 model Prisma.
- [Luồng nghiệp vụ](08-luong-nghiep-vu.md) — luồng đăng nhập, học bài, cấp chứng chỉ end-to-end.

⬅️ [Kiến trúc Backend](03-kien-truc-backend.md) · [Kiến trúc Admin Dashboard](05-kien-truc-admin.md) ➡️
