import { useEffect, useState } from "react";
import { X, MessageCircle } from "lucide-react";
import api from "../../services/api";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface PublicSettings {
  siteName: string;
  zaloPhone: string;
  zaloOaUrl: string;
}

export default function ZaloQRModal({ isOpen, onClose }: Props) {
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  useEffect(() => {
    if (!isOpen || settings) return;
    api
      .get<PublicSettings>("/settings/public")
      .then((res) => setSettings(res.data))
      .catch(() => {
        setSettings({
          siteName: "Trader Community",
          zaloPhone: "",
          zaloOaUrl: "",
        });
      });
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-gold-400/15 bg-ink-900/90 p-6 shadow-lift backdrop-blur-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tightest text-cream">
            Hỗ trợ tạo tài khoản
          </h2>
          <button
            onClick={onClose}
            className="rounded-pill p-1 text-sand transition-colors hover:text-gold-300"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="text-center">
          <p className="mb-5 text-sm text-sand">
            Vui lòng quét mã QR Zalo để được admin hỗ trợ tạo tài khoản
          </p>

          <div className="mb-5 inline-block rounded-2xl border border-gold-400/40 bg-white p-3 shadow-gold-sm">
            <img
              src="/api/settings/zalo-qr.png"
              alt="Mã QR Zalo để liên hệ admin hỗ trợ tạo tài khoản"
              className="h-48 w-48 rounded-lg"
              loading="lazy"
            />
          </div>

          {settings?.zaloPhone && (
            <p className="mb-3 text-sm text-ash">
              SĐT Zalo:{" "}
              <span className="font-mono font-medium text-cream">
                {settings.zaloPhone}
              </span>
            </p>
          )}

          {settings?.zaloOaUrl && (
            <a
              href={settings.zaloOaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold inline-flex items-center gap-2 text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Mở Zalo</span>
            </a>
          )}

          <p className="mt-5 text-xs text-ash">
            Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
          </p>
        </div>
      </div>
    </div>
  );
}
