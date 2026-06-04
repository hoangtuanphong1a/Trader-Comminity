# Kiến trúc Admin Dashboard

Tài liệu mô tả kiến trúc của ứng dụng **Admin Dashboard** (`adminDashboard/`) — trang quản trị nội bộ của nền tảng Trader Community. Trang này dành riêng cho quản trị viên: quản lý người dùng, khóa học, bài học, danh mục, phân quyền học và cấu hình hệ thống, kèm bảng điều khiển thống kê trực quan.

> Mọi đường dẫn endpoint trong tài liệu đều thuộc nhóm route `backend/src/routes/adminRoutes.ts`, gắn dưới tiền tố `/api` (alias `/api/v1`). Xem chi tiết tham số từng endpoint tại [API Reference](06-api-reference.md) và mạch nghiệp vụ tại [Luồng nghiệp vụ](08-luong-nghiep-vu.md).

## 1. Mục đích & stack công nghệ

Admin Dashboard là một SPA (Single Page Application) tách biệt với web học viên (`frontend/`), chạy ở cổng **5174**. Nó dùng chung backend API và cơ chế xác thực JWT, nhưng chỉ phục vụ tài khoản có `role = admin`.

| Hạng mục | Công nghệ |
| --- | --- |
| Build tool | Vite 5 |
| UI | React 18 + TypeScript |
| Styling | TailwindCSS 3, theme dark + light bằng CSS-var tokens (gold/ink) |
| Router | react-router-dom 6 (`BrowserRouter`) |
| Gọi API | axios (instance `adminDashboard/src/services/api.ts`, bóc envelope `{ ok, data }`) |
| Form & validate | react-hook-form + zod 4 (`@hookform/resolvers/zod`) |
| Biểu đồ | **recharts** (AreaChart, BarChart, donut tùy biến) |
| Thông báo | sonner (toast), gắn theo theme hiện tại |
| Icon | lucide-react |

Điểm khởi tạo ứng dụng là `adminDashboard/src/App.tsx`. Cây provider bao ngoài toàn bộ ứng dụng:

```tsx
<ErrorBoundary>
  <ThemeProvider>
    <BrowserRouter>
      <AuthProvider>
        <ThemedToaster />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
</ErrorBoundary>
```

- `ErrorBoundary` (`components/common/ErrorBoundary`) bắt lỗi render toàn cục.
- `ThemeProvider` (`contexts/ThemeContext`) quản lý theme dark/light.
- `AuthProvider` (`contexts/AuthContext`) cung cấp `user`, `isLoading`, `logout` cho toàn ứng dụng.
- `ThemedToaster` đọc `theme` từ `ThemeContext` rồi truyền vào `<Toaster>` của sonner (`position="top-right"`, `richColors`, `closeButton`).

## 2. Cổng RBAC: `AdminGate`

Toàn bộ khu quản trị được bảo vệ bởi component `AdminGate` trong `adminDashboard/src/App.tsx`. Đây là lớp kiểm soát truy cập dựa trên vai trò (RBAC) phía client. Logic gác cổng theo thứ tự ưu tiên:

```tsx
function AdminGate({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Forbidden />;
  if (user.mustChangePassword) return <ForcePasswordChange />;
  return <>{children}</>;
}
```

Diễn giải từng nhánh:

| Điều kiện | Hành vi |
| --- | --- |
| Đang tải phiên (`isLoading`) | Hiển thị `FullPageSpinner` (vòng xoay toàn màn) |
| Chưa đăng nhập (`!user`) | Điều hướng tới `/login` |
| Đã đăng nhập nhưng **không phải admin** (`role !== "admin"`) | Hiển thị màn `Forbidden` |
| Là admin nhưng **bắt buộc đổi mật khẩu** (`mustChangePassword`) | Hiển thị màn `ForcePasswordChange` |
| Hợp lệ | Render nội dung con (`AdminLayout` + các trang) |

### Màn `Forbidden`

Khi tài khoản đăng nhập nhưng không có quyền admin (ví dụ là tài khoản học viên), `Forbidden` hiện thông báo "Tài khoản không có quyền quản trị", in `user?.username` hiện tại và một nút **Đăng xuất** gọi `logout()`. Đây là lớp chặn quan trọng vì cả học viên và admin dùng chung backend; trang quản trị từ chối ngay ở client thay vì cho đi tiếp.

### Màn `ForcePasswordChange`

Khi admin có cờ `mustChangePassword = true` (ví dụ tài khoản mới tạo hoặc vừa được admin khác đặt lại mật khẩu), `AdminGate` chặn lại và bắt buộc đổi mật khẩu trước khi vào bên trong. Màn này render `ChangePasswordForm` với prop `forced` (`components/account/ChangePasswordForm`), trên nền thẻ "Bảo mật → Đổi mật khẩu". Cờ này khớp với cơ chế ép đổi mật khẩu lần đầu của backend (xem [Bảo mật & Xác thực](08-luong-nghiep-vu.md)).

### Route bao ngoài

Trong `AppRoutes`, route gốc và `/login` cũng tuân theo RBAC:

- `"/"` → điều hướng tới `/admin`.
- `"/login"` → nếu đã là admin (`user.role === "admin"`) thì điều hướng tới `/admin`, ngược lại hiển thị trang `Login`.
- `"/admin"` → bọc `<AdminGate><AdminLayout/></AdminGate>` với các route con lồng bên trong.
- `"*"` → trang `NotFoundPage`.

## 3. Bố cục `AdminLayout`

Khung giao diện chung nằm ở `adminDashboard/src/components/admin/AdminLayout.tsx`. Layout chia hai vùng: sidebar điều hướng bên trái và vùng nội dung (header + main) bên phải. Các trang con render qua `<Outlet/>` của react-router.

### Sidebar điều hướng

Danh sách điều hướng là mảng hằng `NAV` (mỗi mục gồm `to`, `label`, `icon` từ lucide-react):

| Nhãn | Đường dẫn | Icon |
| --- | --- | --- |
| Dashboard | `/admin` | `LayoutDashboard` |
| Người dùng | `/admin/users` | `Users` |
| Khóa học | `/admin/courses` | `BookOpen` |
| Categories | `/admin/categories` | `Tag` |
| Phân quyền | `/admin/enrollments` | `Award` |
| Cấu hình | `/admin/settings` | `Settings` |
| Tài khoản | `/admin/account` | `UserCog` |

Mỗi mục là `NavLink`; mục đang active được tô nền `gold-400/10`, chữ vàng và có thanh chỉ dấu bên trái (`before:` pseudo-element). Mục Dashboard dùng `end` để chỉ active ở đúng `/admin`.

- **Sidebar desktop**: cố định rộng `w-64`, ẩn dưới breakpoint `lg`.
- **Drawer mobile**: dưới `lg`, sidebar ẩn; bấm nút `Menu` ở header mở drawer phủ toàn màn (overlay `bg-scrim/70` + blur), bấm ra ngoài hoặc nút `X` để đóng. State đóng/mở giữ ở `useState(open)`.
- **Chân sidebar**: hiển thị `user?.fullName` và nút **Đăng xuất** (màu đỏ) gọi `logout()` rồi `navigate("/login")`.

### Logo

Đầu sidebar dùng component `Logo` (`components/ui/Logo`, size `sm`) kèm badge chữ "Admin" (viền vàng, uppercase) để phân biệt với web học viên. Logo là một `Link` về `/admin`.

### Header & breadcrumb

Header dính trên cùng (`sticky top-0`), nền mờ `ink-900/80` + blur. Bên trái là breadcrumb:

- Luôn có liên kết gốc **Admin** (về `/admin`).
- Nếu không ở trang chủ, thêm dấu `ChevronRight` và nhãn trang hiện tại, lấy từ bảng tra `PATH_LABELS` theo `location.pathname` (mặc định "Admin").

Bên phải header: tên đầy đủ admin (`user?.fullName`, ẩn trên màn nhỏ) và **`ThemeToggle`** để chuyển dark/light.

## 4. Các màn hình quản trị

Các route con của `/admin` được khai báo trong `App.tsx` và cài đặt trong `adminDashboard/src/pages/`. Bảng tổng hợp:

| Màn hình | Đường dẫn | File | Mô tả ngắn | Endpoint admin liên quan |
| --- | --- | --- | --- | --- |
| Dashboard | `/admin` (index) | `pages/adminDashboard/index.tsx` | Tổng quan KPI + biểu đồ recharts (area, bar, donut), top khóa học | `GET /admin/dashboard/overview`, `GET /admin/dashboard/timeseries?days=`, `GET /admin/dashboard/top-courses` |
| Người dùng | `/admin/users` | `pages/admin/AdminUsers.tsx` | Danh sách phân trang, tìm kiếm, lọc trạng thái; tạo user, khóa/mở, đặt lại mật khẩu, xóa mềm, thao tác hàng loạt, xuất CSV | `GET /admin/users`, `POST /admin/users`, `PUT /admin/users/:id/toggle-active`, `PUT /admin/users/:id/password`, `DELETE /admin/users/:id`, `POST /admin/users/bulk/toggle`, `POST /admin/users/bulk/delete`, `GET /admin/users/export.csv` |
| Khóa học | `/admin/courses` | `pages/admin/AdminCourses.tsx` | CRUD khóa học, ẩn/hiện, gán category; quản lý bài học (thêm/xóa, kéo-thả sắp xếp, bật xem thử, upload video/tài liệu) | `GET/POST /admin/courses`, `PUT /admin/courses/:id`, `PUT /admin/courses/:id/toggle-active`, `DELETE /admin/courses/:id`, `GET/POST /admin/courses/:id/videos`, `PUT /admin/videos/:id`, `PUT /admin/videos/reorder`, `DELETE /admin/videos/:id`, `POST /admin/uploads/video`, `POST /admin/uploads/document` |
| Categories | `/admin/categories` | `pages/admin/AdminCategories.tsx` | Danh mục khóa học: thêm/sửa (tên + thứ tự `sortOrder`), xóa; hiển thị slug và số khóa học | `GET /admin/categories`, `POST /admin/categories`, `PUT /admin/categories/:id`, `DELETE /admin/categories/:id` |
| Phân quyền | `/admin/enrollments` | `pages/admin/AdminEnrollments.tsx` | Cấp/thu hồi quyền học khóa cho user, kèm ngày hết hạn tùy chọn; danh sách phân trang + tìm kiếm | `GET /admin/enrollments`, `POST /admin/enrollments`, `DELETE /admin/enrollments/:id` |
| Cấu hình | `/admin/settings` | `pages/admin/AdminSettings.tsx` | Cài đặt website (tên, khẩu hiệu, email hỗ trợ), Zalo (SĐT/URL OA) với QR preview trực tiếp, người ký chứng chỉ | `GET /admin/settings`, `PUT /admin/settings` (preview QR dùng `GET /api/settings/zalo-qr.png`) |
| Tài khoản | `/admin/account` | `pages/AccountPage.tsx` | Hồ sơ admin, đổi mật khẩu, bật 2FA TOTP | Dùng các endpoint `/auth/*` (profile, đổi mật khẩu, 2FA) — xem [API Reference](06-api-reference.md) |

### 4.1. Dashboard (thống kê + recharts)

`pages/adminDashboard/index.tsx` gọi song song ba endpoint thống kê và dựng giao diện gồm:

- **Hàng KPI** (6 thẻ `KpiCard`): Người dùng, Khóa học, Bài giảng, Lượt ghi danh, Đăng nhập 24h, Khóa hoàn thành — đọc từ `GET /admin/dashboard/overview`. Hầu hết thẻ là liên kết sâu (deep-link) tới trang tương ứng.
- **Biểu đồ vùng** (recharts `AreaChart`): "Người dùng & đăng nhập" theo ngày.
- **Donut tỷ lệ hoàn thành** (`ProgressDonut`, SVG tùy biến) tính `completedCourses / enrollmentCount`.
- **Biểu đồ cột** (recharts `BarChart`): "Tiến độ học theo ngày" (số video xem & khóa hoàn thành).
- **Top khóa học**: từ `GET /admin/dashboard/top-courses`, mỗi mục liên kết tới `/admin/courses?search=<tên>`.

Bộ lọc khoảng thời gian là một `Select` (7/14/30/60/90 ngày); thay đổi `days` sẽ gọi lại `GET /admin/dashboard/timeseries?days=`. Kiểu dữ liệu định nghĩa ở `pages/adminDashboard/types.ts`; các sub-component đặt cạnh: `KpiCard.tsx`, `ProgressDonut.tsx`.

### 4.2. Người dùng

Cài đặt nhiều thao tác nhất: form tạo user validate bằng zod (username `^[a-zA-Z0-9._-]+$`, mật khẩu ≥8 ký tự có chữ + số), tìm kiếm có debounce 300ms (hook `useDebounced`), lọc theo trạng thái hoạt động, chọn nhiều dòng để khóa/mở/xóa hàng loạt, và tải CSV (tải dạng `blob`). Dùng `DataTable` (có chọn dòng), `Pagination`, `ConfirmDialog`, `PromptDialog`. Khi đặt lại mật khẩu, người dùng sẽ phải đổi mật khẩu khi đăng nhập lại (gắn với cờ `mustChangePassword` ở mục 2).

### 4.3. Khóa học

Mỗi khóa hiển thị dạng thẻ có thể mở rộng. Khi mở, tải danh sách bài học (`GET /admin/courses/:id/videos`) và cho phép kéo-thả sắp xếp (component `SortableVideoList` dùng @dnd-kit, lưu qua `PUT /admin/videos/reorder`). Form thêm bài học đổi ô nhập theo `contentType` (`video|pdf|word|markdown|text`): loại video/pdf/word dùng `videoUrl` + uploader; markdown/text dùng `contentText`. Có uploader riêng `ThumbnailUploader`, `VideoUploader`, `DocumentUploader`.

### 4.4. Cấu hình (Settings)

Form lưu các khóa cấu hình: `site_name`, `site_tagline`, `support_email`, `zalo_phone`, `zalo_oa_url`, `certificate_signer`. Khu vực Zalo có **QR preview trực tiếp**: client dựng `liveTarget` (ưu tiên URL OA, nếu trống thì `https://zalo.me/<phone>`), debounce 400ms, rồi gọi ảnh `GET /api/settings/zalo-qr.png?data=...` để xem trước trước khi bấm lưu. `certificate_signer` là tên người ký in trên chứng chỉ PDF (xem [Chứng chỉ](08-luong-nghiep-vu.md)).

## 5. Component dùng chung đáng chú ý

### `Select` — dropdown tùy biến (accessible, theme)

`adminDashboard/src/components/ui/Select.tsx` thay thế `<select>` gốc của trình duyệt — vì popup mặc định không tuân theo theme gold/ink. Đặc điểm:

- **Có thể truy cập (a11y)**: trigger là `<button>` với `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`; danh sách là `<ul role="listbox">` với các `<li role="option" aria-selected>`.
- **Điều hướng bàn phím**: `ArrowDown/ArrowUp`, `Home/End`, `Enter`/`Space` để chọn, `Escape`/`Tab` để đóng; mục đang highlight được cuộn vào tầm nhìn.
- **Đóng khi click ra ngoài** (lắng nghe `mousedown` trên `document`).
- **Theme**: nền `ink-800`, viền `gold-400`, mục chọn có dấu `Check`, panel dùng class `dd-panel` + `shadow-lift`.
- **API**: `value`, `onChange`, `options: { value, label }[]`, kèm `placeholder`, `disabled`, `className` (chỉnh kích thước/bo góc của trigger), `ariaLabel`, `id`.

Select được dùng rộng rãi: lọc trạng thái user, chọn vai trò, chọn category/loại bài học (Khóa học), chọn user/khóa học (Phân quyền), chọn khoảng thời gian (Dashboard). Thường bọc trong `Controller` của react-hook-form khi nằm trong form.

### `DataTable`

`components/admin/DataTable.tsx` là bảng generic `<T>`. Nhận `rows`, `columns` (mỗi cột có `key`, `header`, `render`, `className`), `rowKey`. Hỗ trợ trạng thái `loading` (spinner), `emptyMessage`, và **chọn dòng** khi bật `selectable` (checkbox "chọn tất cả" ở header + checkbox từng dòng, qua `selectedIds`, `onSelectChange`, `onSelectAll`, `selectableId`). Dòng được chọn tô nền vàng nhạt. Dùng ở trang Người dùng và Phân quyền.

### `Pagination`

`components/admin/Pagination.tsx` nhận `page`, `pageSize`, `total`, `totalPages`, `onPageChange`. Tự ẩn khi `total === 0`. Hiển thị khoảng "Hiển thị {start}-{end} trong {total}" và hai nút trước/sau (vô hiệu ở biên), badge "{page} / {totalPages}" tô nền gradient vàng. Khớp với envelope phân trang `{ items, pagination }` mà backend trả về (kiểu `Paginated<T>`).

### `ThemeToggle`

`components/ui/ThemeToggle.tsx` là nút tròn chuyển dark/light, đọc/ghi qua `useTheme()` (`ThemeContext`). Icon `Sun` khi đang dark, `Moon` khi đang light; có `aria-label`/`title` tiếng Việt. Đặt ở góc phải header của `AdminLayout`. Theme cũng truyền vào toaster qua `ThemedToaster`.

> Quy ước theme: dùng class semantic + token cố định (gold/ink/cocoa/scrim/cream/sand/ash), không hardcode màu — xem [Frontend theming](04-kien-truc-frontend.md) nếu có trang chung.

---

⬅️ [Kiến trúc Frontend](04-kien-truc-frontend.md) · [API Reference](06-api-reference.md) ➡️
