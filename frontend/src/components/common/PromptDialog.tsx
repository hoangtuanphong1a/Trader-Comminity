import { useEffect, useState } from "react";
import { X } from "lucide-react";

interface Props {
  isOpen: boolean;
  title: string;
  description?: string;
  placeholder?: string;
  inputType?: "text" | "password";
  confirmText?: string;
  cancelText?: string;
  onSubmit: (value: string) => void;
  onClose: () => void;
}

export default function PromptDialog({
  isOpen,
  title,
  description,
  placeholder,
  inputType = "text",
  confirmText,
  cancelText,
  onSubmit,
  onClose,
}: Props) {
  const [value, setValue] = useState("");
  const confirmLabel = confirmText ?? "Xác nhận";
  const cancelLabel = cancelText ?? "Hủy";

  useEffect(() => {
    if (isOpen) setValue("");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmit(value);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-gold-400/12 bg-ink-900/90 p-6 shadow-lift backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between">
          <h2 className="font-display text-lg font-semibold tracking-tightest text-cream">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="text-ash transition-colors hover:text-cream"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {description && <p className="mb-4 text-sm text-sand">{description}</p>}
        <input
          autoFocus
          type={inputType}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="mb-4 w-full rounded-xl border border-gold-400/15 bg-ink-800 px-4 py-2.5 text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-pill border border-gold-400/20 px-4 py-2 text-sm text-sand transition-colors hover:border-gold-400/40 hover:text-cream"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="rounded-pill bg-gold-grad px-4 py-2 text-sm font-semibold text-cocoa shadow-gold-sm transition-all hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
