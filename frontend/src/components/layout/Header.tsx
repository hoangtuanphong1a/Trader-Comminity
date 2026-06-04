import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { LogOut, User, Menu, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Logo from "../ui/Logo";
import ThemeToggle from "../ui/ThemeToggle";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navLink =
    "group relative text-sm font-medium text-sand transition-colors hover:text-cream";
  const underline =
    "absolute -bottom-1.5 left-0 h-px bg-gold-400 transition-all duration-300";

  return (
    <header className="sticky top-0 z-40 border-b border-gold-400/10 bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          to="/dashboard"
          className="flex items-center"
          aria-label="Trader Community"
        >
          <Logo size="sm" />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 md:flex">
          <NavLink to="/dashboard" className={navLink}>
            {({ isActive }) => (
              <>
                Khóa học của tôi
                <span className={`${underline} ${isActive ? "w-full" : "w-0 group-hover:w-full"}`} />
              </>
            )}
          </NavLink>
          <NavLink to="/" end className={navLink}>
            {({ isActive }) => (
              <>
                Tất cả khóa học
                <span className={`${underline} ${isActive ? "w-full" : "w-0 group-hover:w-full"}`} />
              </>
            )}
          </NavLink>
          <NavLink to="/chung-chi" className={navLink}>
            {({ isActive }) => (
              <>
                Chứng chỉ
                <span className={`${underline} ${isActive ? "w-full" : "w-0 group-hover:w-full"}`} />
              </>
            )}
          </NavLink>
          <Link
            to="/tai-khoan"
            className="flex items-center gap-2 border-l border-gold-400/15 pl-5 text-sm text-sand transition-colors hover:text-cream"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                className="h-7 w-7 rounded-full border border-gold-400/25 object-cover"
              />
            ) : (
              <span className="grid h-7 w-7 place-items-center rounded-full border border-gold-400/25 bg-gold-400/5 text-gold-300">
                <User className="h-3.5 w-3.5" />
              </span>
            )}
            <span className="max-w-[150px] truncate text-cream">{user.fullName}</span>
          </Link>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-sand transition-colors hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            <span>Thoát</span>
          </button>
        </nav>

        {/* Mobile menu button */}
        <button
          className="p-1 text-cream md:hidden"
          onClick={() => setOpen((s) => !s)}
          aria-label="Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-gold-400/10 bg-ink-950/95 backdrop-blur-xl md:hidden">
          <nav className="space-y-1 px-5 py-4">
            {[
              { to: "/dashboard", label: "Khóa học của tôi", end: false },
              { to: "/", label: "Tất cả khóa học", end: true },
              { to: "/chung-chi", label: "Chứng chỉ", end: false },
              { to: "/tai-khoan", label: "Tài khoản", end: false },
            ].map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 text-sm transition ${
                    isActive
                      ? "bg-gold-400/10 text-gold-200"
                      : "text-sand hover:bg-gold-400/5 hover:text-cream"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="my-2 border-t border-gold-400/10" />
            <ThemeToggle variant="full" />
            <div className="truncate px-3 py-2 text-xs text-ash">{user.fullName}</div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-400 hover:bg-gold-400/5"
            >
              <LogOut className="h-4 w-4" />
              <span>Thoát</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
