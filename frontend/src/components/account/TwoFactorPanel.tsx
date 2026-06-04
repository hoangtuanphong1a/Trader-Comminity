import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, ShieldOff, ShieldPlus, Loader2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { setup2FA, activate2FA, disable2FA } from "../../services/account";
import { getErrorMessage } from "../../utils/errorMessage";
import ConfirmDialog from "../common/ConfirmDialog";
import type { TwoFactorSetup } from "../../types";

/** Enable / disable TOTP two-factor auth for the signed-in account. */
export default function TwoFactorPanel() {
  const { user, reloadUser } = useAuth();
  const enabled = !!user?.twoFactorEnabled;
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  const begin = async () => {
    setBusy(true);
    try {
      setSetup(await setup2FA());
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const activate = async () => {
    if (!/^\d{6}$/.test(code)) return toast.error("Mã 2FA gồm 6 chữ số");
    setBusy(true);
    try {
      await activate2FA(code);
      await reloadUser();
      setSetup(null);
      setCode("");
      toast.success("Đã bật xác thực 2 lớp");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      await disable2FA();
      await reloadUser();
      toast.success("Đã tắt xác thực 2 lớp");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl border ${
            enabled
              ? "border-gold-400/30 bg-gold-400/10 text-gold-300"
              : "border-gold-400/15 bg-ink-800/70 text-ash"
          }`}
        >
          {enabled ? <ShieldCheck className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
        </span>
        <div>
          <p className="text-sm font-medium text-cream">Xác thực 2 lớp (2FA)</p>
          <p className="text-xs text-ash">
            {enabled ? "Đang bật — mã TOTP yêu cầu khi đăng nhập." : "Đang tắt — tăng bảo mật cho tài khoản."}
          </p>
        </div>
        <span
          className={`ml-auto rounded-pill px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
            enabled ? "bg-gold-400/15 text-gold-300" : "bg-ink-800 text-ash"
          }`}
        >
          {enabled ? "Bật" : "Tắt"}
        </span>
      </div>

      {/* Disabled → offer to enable */}
      {!enabled && !setup && (
        <button onClick={begin} disabled={busy} className="btn-outline text-sm disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldPlus className="h-4 w-4" />}
          Bật 2FA
        </button>
      )}

      {/* Setup in progress → scan QR + activate */}
      {!enabled && setup && (
        <div className="rounded-2xl border border-gold-400/12 bg-ink-850/60 p-5">
          <p className="mb-3 text-sm text-sand">
            Quét mã QR bằng ứng dụng Authenticator (Google Authenticator, Authy…), rồi nhập mã 6 số để kích hoạt.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <img
              src={setup.qrDataUrl}
              alt="Mã QR 2FA"
              className="h-40 w-40 shrink-0 rounded-xl border border-gold-400/15 bg-white p-2"
            />
            <div className="min-w-0 flex-1">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-kicker text-ash">
                Khóa thủ công
              </p>
              <p className="mb-4 break-all rounded-lg border border-gold-400/10 bg-ink-900/60 p-2 font-mono text-xs text-sand">
                {setup.otpauthUrl}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  className="w-32 rounded-xl border border-gold-400/15 bg-ink-800/70 px-3 py-2 text-center font-mono text-lg tracking-[0.4em] text-cream focus:border-gold-400/70 focus:outline-none"
                />
                <button onClick={activate} disabled={busy} className="btn-gold text-sm disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  Kích hoạt
                </button>
                <button
                  onClick={() => {
                    setSetup(null);
                    setCode("");
                  }}
                  className="btn-outline text-sm"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enabled → offer to disable */}
      {enabled && (
        <button
          onClick={() => setConfirmOff(true)}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-pill border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-60"
        >
          <ShieldOff className="h-4 w-4" />
          Tắt 2FA
        </button>
      )}

      <ConfirmDialog
        isOpen={confirmOff}
        title="Tắt xác thực 2 lớp?"
        description="Tài khoản sẽ kém an toàn hơn. Bạn có thể bật lại bất cứ lúc nào."
        confirmText="Tắt 2FA"
        variant="danger"
        onConfirm={turnOff}
        onClose={() => setConfirmOff(false)}
      />
    </div>
  );
}
