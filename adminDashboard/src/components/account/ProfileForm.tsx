import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Save, Lock } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { updateProfile } from "../../services/account";
import { getErrorMessage } from "../../utils/errorMessage";

const inputCls =
  "w-full rounded-xl border border-gold-400/15 bg-ink-800/70 px-4 py-2.5 text-sm text-cream placeholder-ash/60 transition-colors focus:border-gold-400/70 focus:outline-none focus:ring-2 focus:ring-gold-400/15";
const lockedCls =
  "flex w-full items-center gap-2 rounded-xl border border-gold-400/10 bg-ink-850/60 px-4 py-2.5 text-sm text-ash";

/** Self-service edit of the signed-in admin's profile (fullName / email / phone). */
export default function ProfileForm() {
  const { user, reloadUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);

  // Re-sync if the user object arrives/refreshes after mount.
  useEffect(() => {
    setFullName(user?.fullName ?? "");
    setEmail(user?.email ?? "");
    setPhone(user?.phone ?? "");
  }, [user?.fullName, user?.email, user?.phone]);

  const dirty =
    fullName !== (user?.fullName ?? "") ||
    email !== (user?.email ?? "") ||
    phone !== (user?.phone ?? "");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error("Họ tên không được để trống");
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      await reloadUser();
      toast.success("Đã cập nhật hồ sơ");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-sand">Họ tên</label>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={inputCls}
          placeholder="Họ và tên"
          maxLength={100}
          disabled={saving}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-sand">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
            placeholder="email@vidu.com"
            maxLength={100}
            disabled={saving}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-sand">Số điện thoại</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputCls}
            placeholder="09xxxxxxxx"
            maxLength={20}
            disabled={saving}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-sand">Username</label>
          <div className={lockedCls}>
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-cream">{user?.username || "—"}</span>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-sand">Vai trò</label>
          <div className={lockedCls}>
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="text-cream">Quản trị</span>
          </div>
        </div>
      </div>
      <p className="text-xs text-ash">Username và vai trò không thể tự đổi.</p>

      <button
        type="submit"
        disabled={saving || !dirty}
        className="btn-gold disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Save className="h-4 w-4" />
        {saving ? "Đang lưu..." : "Lưu thay đổi"}
      </button>
    </form>
  );
}
