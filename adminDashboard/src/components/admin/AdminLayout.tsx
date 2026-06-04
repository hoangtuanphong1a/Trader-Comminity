import { useState } from "react";
import { Link, NavLink, useNavigate, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Award,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Tag,
  Settings,
  UserCog,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import Logo from "../ui/Logo";
import ThemeToggle from "../ui/ThemeToggle";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Người dùng", icon: Users },
  { to: "/admin/courses", label: "Khóa học", icon: BookOpen },
  { to: "/admin/categories", label: "Categories", icon: Tag },
  { to: "/admin/enrollments", label: "Phân quyền", icon: Award },
  { to: "/admin/settings", label: "Cấu hình", icon: Settings },
  { to: "/admin/account", label: "Tài khoản", icon: UserCog },
];

const PATH_LABELS: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/users": "Người dùng",
  "/admin/courses": "Khóa học",
  "/admin/categories": "Categories",
  "/admin/enrollments": "Phân quyền",
  "/admin/settings": "Cấu hình",
  "/admin/account": "Tài khoản",
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const currentLabel = PATH_LABELS[location.pathname] ?? "Admin";

  return (
    <div className="min-h-screen bg-ink-950 flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-64 bg-ink-900 border-r border-gold-400/10 flex-col flex-shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-gold-400/10">
          <Link to="/admin" className="flex items-center gap-2">
            <Logo size="sm" />
            <span className="rounded-md border border-gold-400/25 bg-gold-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-200">
              Admin
            </span>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-pill px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-gold-400/10 text-gold-200 before:absolute before:left-0 before:top-1/2 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-gold-400"
                    : "text-sand hover:bg-gold-400/5 hover:text-cream"
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-gold-400/10 space-y-2">
          <div className="px-3 py-1 text-xs text-ash truncate">{user?.fullName}</div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-pill text-sm text-red-400 transition-colors hover:bg-red-500/10"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-scrim/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="relative w-64 bg-ink-900 border-r border-gold-400/10 flex flex-col">
            <div className="h-16 flex items-center justify-between px-4 border-b border-gold-400/10">
              <Link
                to="/admin"
                className="flex items-center gap-2"
                onClick={() => setOpen(false)}
              >
                <Logo size="sm" />
                <span className="rounded-md border border-gold-400/25 bg-gold-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-200">
                  Admin
                </span>
              </Link>
              <button onClick={() => setOpen(false)} className="text-sand transition-colors hover:text-cream" aria-label="Đóng menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/admin"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-pill px-3 py-2.5 text-sm transition-colors ${
                      isActive
                        ? "bg-gold-400/10 text-gold-200 before:absolute before:left-0 before:top-1/2 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-gold-400"
                        : "text-sand hover:bg-gold-400/5 hover:text-cream"
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="px-3 py-4 border-t border-gold-400/10">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-pill text-sm text-red-400 transition-colors hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-ink-900/80 backdrop-blur-xl border-b border-gold-400/10 flex items-center px-4 sm:px-6 sticky top-0 z-30">
          <button
            className="lg:hidden text-sand transition-colors hover:text-cream mr-3"
            onClick={() => setOpen(true)}
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <nav aria-label="Breadcrumb" className="flex items-center text-sm text-sand">
            <Link to="/admin" className="transition-colors hover:text-cream">
              Admin
            </Link>
            {location.pathname !== "/admin" && (
              <>
                <ChevronRight className="w-4 h-4 mx-1 text-ash" />
                <span className="text-cream">{currentLabel}</span>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm text-sand">
            <span className="hidden sm:inline max-w-[200px] truncate text-cream">{user?.fullName}</span>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
