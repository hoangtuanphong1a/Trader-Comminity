import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import Logo from "../ui/Logo";
import ThemeToggle from "../ui/ThemeToggle";

const LINKS = [
  { label: "Khóa học", to: "/khoa-hoc" },
  { label: "Cộng đồng", to: "/cong-dong" },
  { label: "Chứng thực", to: "/loi-chung-thuc" },
  { label: "Về chúng tôi", to: "/ve-chung-toi" },
  { label: "Blog", to: "/blog" },
  { label: "Liên hệ", to: "/lien-he" },
];

interface Props {
  onRegister: () => void;
}

/** Premium sticky top navigation for the public marketing surface. */
export default function PublicNav({ onRegister }: Props) {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-gold-400/10 bg-ink-950/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center" aria-label="Trader Community">
          <Logo size="md" />
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-7 lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className="group relative text-sm font-medium text-sand transition-colors hover:text-cream"
            >
              {({ isActive }) => (
                <>
                  <span className={isActive ? "text-cream" : ""}>{l.label}</span>
                  <span
                    className={`absolute -bottom-1.5 left-0 h-px bg-gold-400 transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          <button
            onClick={() => navigate("/login")}
            className="text-sm font-semibold text-cream/90 transition-colors hover:text-gold-300"
          >
            Đăng nhập
          </button>
          <button onClick={onRegister} className="btn-gold px-5 py-2.5 text-sm">
            Tham gia ngay
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-lg text-cream lg:hidden"
          aria-label="Mở menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile sheet */}
      {open && (
        <div className="border-t border-gold-400/10 bg-ink-950/95 px-5 py-6 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col gap-4">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="text-base font-medium text-sand hover:text-cream"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            <ThemeToggle variant="full" className="justify-center border border-gold-400/20" />
            <button
              onClick={() => navigate("/login")}
              className="btn-outline w-full py-3 text-sm"
            >
              Đăng nhập
            </button>
            <button
              onClick={() => {
                setOpen(false);
                onRegister();
              }}
              className="btn-gold w-full py-3 text-sm"
            >
              Tham gia ngay
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
