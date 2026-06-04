import { useEffect, useState } from "react";
import api from "../../services/api";
import { toast } from "sonner";
import { Settings, Save, QrCode } from "lucide-react";
import { getErrorMessage } from "../../utils/errorMessage";
import { useDebounced } from "../../hooks/useDebounced";

interface SettingsForm {
  site_name: string;
  site_tagline: string;
  zalo_phone: string;
  zalo_oa_url: string;
  support_email: string;
  certificate_signer: string;
}

const EMPTY: SettingsForm = {
  site_name: "",
  site_tagline: "",
  zalo_phone: "",
  zalo_oa_url: "",
  support_email: "",
  certificate_signer: "",
};

export default function AdminSettings() {
  const [form, setForm] = useState<SettingsForm>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Live QR target — mirrors the backend logic: prefer the OA url, else build
  // zalo.me/<phone>. Debounced so the preview refreshes as the admin types,
  // without needing to save first.
  const liveTarget =
    form.zalo_oa_url.trim() ||
    (form.zalo_phone.trim() ? `https://zalo.me/${form.zalo_phone.replace(/\D/g, "")}` : "");
  const debouncedTarget = useDebounced(liveTarget, 400);
  const qrSrc = debouncedTarget
    ? `/api/settings/zalo-qr.png?data=${encodeURIComponent(debouncedTarget)}`
    : "";

  useEffect(() => {
    api
      .get<Record<string, string>>("/admin/settings")
      .then((res) => {
        setForm({ ...EMPTY, ...res.data });
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const onChange = <K extends keyof SettingsForm>(k: K, v: SettingsForm[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/admin/settings", form);
      toast.success("Đã lưu cấu hình");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-gold-400" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/10 text-gold-300">
          <Settings className="h-5 w-5" />
        </span>
        <h1 className="font-display text-xl font-semibold tracking-tightest text-cream sm:text-2xl">
          Cấu hình hệ thống
        </h1>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Section title="Thông tin website">
            <Field
              label="Tên website"
              value={form.site_name}
              onChange={(v) => onChange("site_name", v)}
              placeholder="Trader Community"
            />
            <Field
              label="Khẩu hiệu"
              value={form.site_tagline}
              onChange={(v) => onChange("site_tagline", v)}
              placeholder="Khóa học trading dành cho cộng đồng"
            />
            <Field
              label="Email hỗ trợ"
              type="email"
              value={form.support_email}
              onChange={(v) => onChange("support_email", v)}
              placeholder="support@example.com"
            />
          </Section>

          <Section title="Đăng ký qua Zalo">
            <Field
              label="SĐT Zalo"
              value={form.zalo_phone}
              onChange={(v) => onChange("zalo_phone", v)}
              placeholder="0900000000"
              hint="Hiển thị dưới mã QR. QR sẽ tự sinh từ SĐT hoặc URL OA bên dưới."
            />
            <Field
              label="URL Zalo OA / link mời (ưu tiên)"
              value={form.zalo_oa_url}
              onChange={(v) => onChange("zalo_oa_url", v)}
              placeholder="https://zalo.me/0900000000"
              hint="Nếu để trống, hệ thống tự dựng URL từ SĐT bên trên."
            />
          </Section>

          <Section title="Chứng chỉ hoàn thành">
            <Field
              label="Người ký (hiển thị trên chứng chỉ PDF)"
              value={form.certificate_signer}
              onChange={(v) => onChange("certificate_signer", v)}
              placeholder="Trader Community Academy"
            />
          </Section>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Đang lưu..." : "Lưu cấu hình"}</span>
            </button>
            <p className="mt-3 text-xs text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </div>
        </div>

        {/* QR Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-5">
            <p className="kicker mb-3">QR Preview · trực tiếp</p>
            {qrSrc ? (
              <div className="inline-block rounded-2xl bg-white p-3">
                <img
                  src={qrSrc}
                  alt="Mã QR đăng ký qua Zalo"
                  className="h-48 w-48"
                />
              </div>
            ) : (
              <div className="grid h-[216px] w-[216px] place-items-center rounded-2xl border border-dashed border-gold-400/20 bg-ink-800/50 text-center">
                <div className="px-4 text-xs text-ash">
                  <QrCode className="mx-auto mb-2 h-6 w-6 text-gold-400/60" />
                  Nhập SĐT hoặc URL Zalo để xem mã QR
                </div>
              </div>
            )}
            <p className="mt-3 break-all text-xs text-ash">
              QR cập nhật trực tiếp từ {form.zalo_oa_url.trim() ? "URL OA" : "SĐT Zalo"} bạn đang nhập.
              {debouncedTarget && (
                <span className="mt-1 block font-mono text-[11px] text-sand">{debouncedTarget}</span>
              )}
            </p>
            <p className="mt-2 text-xs text-ash">Nhớ bấm “Lưu cấu hình” để áp dụng.</p>
          </div>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-4 sm:p-6">
      <h2 className="mb-4 font-display text-sm font-semibold tracking-tightest text-cream">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-sand">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gold-400/15 bg-ink-800 px-3 py-2 text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
      />
      {hint && <p className="mt-1 text-xs text-ash">{hint}</p>}
    </div>
  );
}
