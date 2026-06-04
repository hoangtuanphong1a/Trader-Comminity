import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../contexts/AuthContext";
import { uploadAvatar } from "../../services/account";
import { getErrorMessage } from "../../utils/errorMessage";

function initialsOf(name?: string): string {
  return (name ?? "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Large circular avatar with an upload/change overlay. Persists via the avatar endpoint then reloads the user. */
export default function AvatarUploader() {
  const { user, reloadUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Chỉ chấp nhận file ảnh");
      return;
    }
    setBusy(true);
    try {
      await uploadAvatar(file);
      await reloadUser();
      toast.success("Đã cập nhật ảnh đại diện");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => !busy && inputRef.current?.click()}
        aria-label="Đổi ảnh đại diện"
        className="group relative grid h-32 w-32 place-items-center overflow-hidden rounded-full border-2 border-gold-400/30 bg-ink-800 shadow-lift transition-transform hover:scale-[1.02] sm:h-36 sm:w-36"
      >
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="Ảnh đại diện" className="h-full w-full object-cover" />
        ) : (
          <span className="bg-gold-grad bg-clip-text font-display text-4xl font-bold text-transparent">
            {initialsOf(user?.fullName)}
          </span>
        )}
        {/* Hover overlay — dark scrim + fixed-light content so it reads over any avatar in both themes */}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-scrim/60 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
          {busy ? (
            <Loader2 className="h-6 w-6 animate-spin text-chalk" />
          ) : (
            <>
              <Camera className="h-6 w-6 text-chalk" />
              <span className="text-[11px] font-medium text-chalk">Đổi ảnh</span>
            </>
          )}
        </span>
        {busy && !user?.avatarUrl && (
          <span className="absolute inset-0 grid place-items-center bg-scrim/60">
            <Loader2 className="h-6 w-6 animate-spin text-chalk" />
          </span>
        )}
      </button>
      <span className="pointer-events-none absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full border border-gold-400/30 bg-ink-900 text-gold-300 shadow-lift">
        <Camera className="h-4 w-4" />
      </span>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={onSelect}
      />
    </div>
  );
}
