import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import Header from "./components/layout/Header";
import PublicLayout from "./components/layout/PublicLayout";
import LoginPage from "./pages/user/LoginPage";
import HomePage from "./pages/user/HomePage";
import AboutPage from "./pages/public/AboutPage";
import CoursesPage from "./pages/public/CoursesPage";
import CommunityPage from "./pages/public/CommunityPage";
import BlogPage from "./pages/public/BlogPage";
import ContactPage from "./pages/public/ContactPage";
import TestimonialsPage from "./pages/public/TestimonialsPage";
import EnterprisePage from "./pages/public/EnterprisePage";
import DashboardPage from "./pages/user/DashboardPage";
import CourseDetailPage from "./pages/user/CourseDetailPage";
import VideoWatchPage from "./pages/user/VideoWatchPage";
import AccountPage from "./pages/user/AccountPage";
import CertificatesPage from "./pages/user/CertificatesPage";
import VerifyCertificatePage from "./pages/public/VerifyCertificatePage";
import NotFoundPage from "./pages/NotFoundPage";
import "./index.css";

function FullPageSpinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-ink-950">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-400/30 border-t-gold-400" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  // Note: change-password is voluntary on the user side (Account page), not forced.
  return <>{children}</>;
}

function WithHeader({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}

function AppRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullPageSpinner />;

  return (
    <Routes>
      {/* Public landing */}
      <Route
        path="/"
        element={
          user ? (
            <WithHeader>
              <HomePage />
            </WithHeader>
          ) : (
            <HomePage />
          )
        }
      />
      <Route
        path="/courses/:id"
        element={
          user ? (
            <WithHeader>
              <CourseDetailPage />
            </WithHeader>
          ) : (
            <CourseDetailPage />
          )
        }
      />

      {/* Public marketing pages (shared nav + footer via PublicLayout) */}
      <Route element={<PublicLayout />}>
        <Route path="/khoa-hoc" element={<CoursesPage />} />
        <Route path="/cong-dong" element={<CommunityPage />} />
        <Route path="/ve-chung-toi" element={<AboutPage />} />
        <Route path="/loi-chung-thuc" element={<TestimonialsPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/lien-he" element={<ContactPage />} />
        <Route path="/dich-vu" element={<EnterprisePage />} />
        <Route path="/verify" element={<VerifyCertificatePage />} />
        <Route path="/verify/:code" element={<VerifyCertificatePage />} />
      </Route>

      {/* Auth */}
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      {/* Protected user */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <WithHeader>
              <DashboardPage />
            </WithHeader>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tai-khoan"
        element={
          <ProtectedRoute>
            <WithHeader>
              <AccountPage />
            </WithHeader>
          </ProtectedRoute>
        }
      />
      <Route
        path="/chung-chi"
        element={
          <ProtectedRoute>
            <WithHeader>
              <CertificatesPage />
            </WithHeader>
          </ProtectedRoute>
        }
      />

      {/* Preview videos (isFreePreview) are accessible without auth; backend enforces */}
      <Route
        path="/videos/:id"
        element={
          user ? (
            <WithHeader>
              <VideoWatchPage />
            </WithHeader>
          ) : (
            <VideoWatchPage />
          )
        }
      />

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
