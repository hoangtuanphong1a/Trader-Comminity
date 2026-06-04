import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import ZaloQRModal from "../../components/common/ZaloQRModal";
import Logo from "../../components/ui/Logo";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { Eye, EyeOff, Shield, ArrowLeft, Sparkles, MessageCircle } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [showZalo, setShowZalo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { login, twoFactorRequired } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(username, password, twoFactorRequired ? twoFactorCode : undefined);
      navigate("/");
    } catch (err: any) {
      const code = err?.response?.data?.error?.code;
      const message =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        "Đăng nhập thất bại";
      setError(code === "TWO_FACTOR_REQUIRED" ? "Vui lòng nhập mã 2FA" : message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-gold-400/15 bg-ink-800/70 px-4 py-3 text-cream placeholder-ash/60 transition-colors focus:border-gold-400/70 focus:outline-none focus:ring-2 focus:ring-gold-400/15";

  return (
    <div className="grain relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 p-4">
      <div className="absolute inset-0 bg-radial-gold" />
      <div
        className="absolute -left-24 bottom-0 h-80 w-80 animate-float rounded-full bg-gold-700/10 blur-3xl"
        aria-hidden
      />

      <Link
        to="/"
        className="absolute left-5 top-5 inline-flex items-center gap-1.5 text-sm text-sand transition-colors hover:text-cream"
      >
        <ArrowLeft className="h-4 w-4" />
        Trang chủ
      </Link>

      <div className="absolute right-5 top-5 flex items-center gap-2">
        <ThemeToggle />
      </div>

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900/80 shadow-lift backdrop-blur-xl lg:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-gold-400/10 bg-gradient-to-br from-ink-800 to-ink-950 p-10 lg:flex">
          <div className="absolute inset-0 bg-radial-gold" />
          <div className="relative">
            <Logo size="lg" />
          </div>
          <div className="relative">
            <Sparkles className="mb-4 h-7 w-7 text-gold-400/60" />
            <h2 className="font-display text-3xl font-semibold leading-tight text-cream">
              Chào mừng trở lại với{" "}
              <span className="text-gold-gradient">hành trình</span> của bạn.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-sand">
              Đăng nhập để tiếp tục các khóa học, theo dõi tiến độ và nhận chứng chỉ.
            </p>
          </div>
          <p className="relative text-xs text-ash">
            ⚠︎ Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
          </p>
        </div>

        {/* Form */}
        <div className="p-8 sm:p-10">
          <div className="mb-8 lg:hidden">
            <Logo size="md" />
          </div>
          <p className="kicker mb-2">Đăng nhập</p>
          <h1 className="mb-7 font-display text-3xl font-semibold tracking-tightest text-cream">
            Tiếp tục học
          </h1>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-sand">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputCls}
                placeholder="Nhập username"
                autoComplete="username"
                required
                disabled={submitting}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-sand">Mật khẩu</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pr-11`}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ash transition-colors hover:text-gold-300"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {twoFactorRequired && (
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-sand">
                  <Shield className="h-4 w-4 text-gold-400" />
                  Mã 2FA (6 chữ số)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                  className={`${inputCls} text-center font-mono text-lg tracking-[0.5em]`}
                  placeholder="000000"
                  autoComplete="one-time-code"
                  required
                  disabled={submitting}
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-gold w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          <div className="mt-7 border-t border-gold-400/10 pt-6 text-center text-sm text-sand">
            Chưa có tài khoản?{" "}
            <button
              onClick={() => setShowZalo(true)}
              className="inline-flex items-center gap-1 font-semibold text-gold-300 transition-colors hover:text-gold-200"
              type="button"
            >
              <MessageCircle className="h-4 w-4" />
              Liên hệ qua Zalo
            </button>
          </div>
        </div>
      </div>

      <ZaloQRModal isOpen={showZalo} onClose={() => setShowZalo(false)} />
    </div>
  );
}
