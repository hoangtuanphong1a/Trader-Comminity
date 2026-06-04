import { type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { LogOut } from "lucide-react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import AdminLayout from "./components/admin/AdminLayout";
import Login from "./pages/Login";
import AdminDashboard from "./pages/adminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminEnrollments from "./pages/admin/AdminEnrollments";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminSettings from "./pages/admin/AdminSettings";
import AccountPage from "./pages/AccountPage";
import NotFoundPage from "./pages/NotFoundPage";
import ChangePasswordForm from "./components/account/ChangePasswordForm";
import "./index.css";

function FullPageSpinner() {
  return (
    <div className="flex h-screen items-center justify-center bg-ink-950">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-400/30 border-t-gold-400" />
    </div>
  );
}

function Forbidden() {
  const { user, logout } = useAuth();
  return (
    <div className="grain relative flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden bg-ink-950 px-6 text-center">
      <div className="absolute inset-0 bg-radial-gold" aria-hidden />
      <div className="relative">
        <p className="kicker mb-3">Truy cập bị từ chối</p>
        <h1 className="font-display text-3xl font-semibold tracking-tightest text-cream">
          Tài khoản không có quyền quản trị
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sand">
          Vui lòng đăng nhập bằng tài khoản admin. Tài khoản hiện tại:{" "}
          <span className="text-cream">{user?.username}</span>.
        </p>
        <button onClick={() => logout()} className="btn-outline mx-auto mt-7">
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

function ForcePasswordChange() {
  return (
    <div className="grain relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 p-4">
      <div className="absolute inset-0 bg-radial-gold" aria-hidden />
      <div className="relative w-full max-w-md rounded-3xl border border-gold-400/15 bg-ink-900/80 p-7 shadow-lift backdrop-blur-xl">
        <p className="kicker mb-2">Bảo mật</p>
        <h1 className="mb-2 font-display text-2xl font-semibold tracking-tightest text-cream">
          Đổi mật khẩu
        </h1>
        <p className="mb-6 text-sm text-sand">
          Bạn cần đặt mật khẩu mới trước khi vào khu quản trị.
        </p>
        <ChangePasswordForm forced />
      </div>
    </div>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Forbidden />;
  if (user.mustChangePassword) return <ForcePasswordChange />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;

  return (
    <Routes>
      <Route
        path="/login"
        element={user && user.role === "admin" ? <Navigate to="/admin" replace /> : <Login />}
      />
      <Route path="/" element={<Navigate to="/admin" replace />} />

      <Route
        path="/admin"
        element={
          <AdminGate>
            <AdminLayout />
          </AdminGate>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="enrollments" element={<AdminEnrollments />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="account" element={<AccountPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}

export default function App() {
  return (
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
  );
}
