import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Logo from "../components/ui/Logo";
import { Eye, EyeOff, Shield, ShieldCheck } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, twoFactorRequired } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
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
      <div className="absolute inset-0 bg-radial-gold" aria-hidden />
      <div
        className="absolute -left-24 bottom-0 h-80 w-80 animate-float rounded-full bg-gold-700/10 blur-3xl"
        aria-hidden
      />

      <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900/80 p-8 shadow-lift backdrop-blur-xl sm:p-10">
        <Logo size="md" />

        <div className="mt-8 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-gold-400" />
          <p className="kicker">Khu quản trị</p>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tightest text-cream">
          Đăng nhập quản trị
        </h1>
        <p className="mt-2 text-sm text-sand">Dành riêng cho quản trị viên hệ thống.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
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
      </div>
    </div>
  );
}
