import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { changePassword } from "../../services/account";
import { getErrorMessage } from "../../utils/errorMessage";

const inputCls =
  "w-full rounded-xl border border-gold-400/15 bg-ink-800/70 px-4 py-3 text-cream placeholder-ash/60 transition-colors focus:border-gold-400/70 focus:outline-none focus:ring-2 focus:ring-gold-400/15";

/**
 * Mirrors the backend passwordSchema: ≥ 8 chars, at least one letter and one digit.
 * Returns an error message (or null when valid).
 */
function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "Mật khẩu mới tối thiểu 8 ký tự";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Mật khẩu phải gồm cả chữ và số";
  return null;
}

/**
 * Change-password form. On success the backend revokes all sessions, so we log
 * out locally and bounce to /login. `forced` tweaks copy for the
 * mustChangePassword gate.
 */
export default function ChangePasswordForm({ forced = false }: { forced?: boolean }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const v = validatePassword(next);
    if (v) return setError(v);
    if (next !== confirm) return setError("Xác nhận mật khẩu không khớp");
    setSubmitting(true);
    try {
      await changePassword(current, next);
      toast.success("Đổi mật khẩu thành công, vui lòng đăng nhập lại");
      await logout();
      navigate("/login");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-sand">Mật khẩu hiện tại</label>
        <input
          type={show ? "text" : "password"}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={inputCls}
          placeholder="Nhập mật khẩu hiện tại"
          autoComplete="current-password"
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-sand">Mật khẩu mới</label>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className={`${inputCls} pr-11`}
            placeholder="Tối thiểu 8 ký tự, có chữ và số"
            autoComplete="new-password"
            required
            disabled={submitting}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ash transition-colors hover:text-gold-300"
            tabIndex={-1}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-sand">Xác nhận mật khẩu mới</label>
        <input
          type={show ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputCls}
          placeholder="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          required
          disabled={submitting}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-gold disabled:opacity-60">
        <KeyRound className="h-4 w-4" />
        {submitting
          ? "Đang xử lý..."
          : forced
            ? "Đổi mật khẩu & tiếp tục"
            : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
