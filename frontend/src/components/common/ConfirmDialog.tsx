import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface Props {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "default";
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmText,
  cancelText,
  variant = "default",
  onConfirm,
  onClose,
}: Props) {
  const confirmLabel = confirmText ?? "Xác nhận";
  const cancelLabel = cancelText ?? "Hủy";

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-3xl border border-gold-400/15 bg-ink-900 p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {isDanger && (
              <div className="rounded-full bg-red-500/15 p-2">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
            )}
            <h2
              id="confirm-dialog-title"
              className="font-display text-lg font-semibold tracking-tightest text-cream"
            >
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-pill p-1 text-ash transition-colors hover:text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {description && (
          <p className="mb-6 text-sm text-sand">{description}</p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline px-4 py-2 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={
              isDanger
                ? "rounded-pill bg-red-600 px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
                : "btn-gold px-4 py-2 text-sm"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
