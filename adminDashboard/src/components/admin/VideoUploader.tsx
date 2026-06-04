import { useRef, useState } from "react";
import { UploadCloud, X, Film } from "lucide-react";
import { toast } from "sonner";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/errorMessage";

interface Props {
  /** Current videoUrl value (may be a local /uploads path or an external URL). */
  value?: string;
  onChange: (url: string) => void;
}

const ACCEPT = "video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska";

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/** Uploads a video file to the backend and reports the returned /uploads path via onChange. */
export default function VideoUploader({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const isLocalUpload = !!value && value.startsWith("/uploads/videos/");

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("video/")) {
      toast.error("Chỉ chấp nhận file video");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ url: string; bytes: number }>(
        "/admin/uploads/video",
        fd,
        {
          headers: { "Content-Type": "multipart/form-data" },
          // Videos can be large — no axios timeout, report upload progress.
          timeout: 0,
          onUploadProgress: (e) => {
            if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
          },
        },
      );
      onChange(res.data.url);
      toast.success(`Tải video thành công (${fmtBytes(res.data.bytes)})`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Tải video thất bại"));
    } finally {
      setUploading(false);
    }
  };

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  return (
    <div>
      {isLocalUpload ? (
        <div className="flex items-center gap-3 rounded-xl border border-gold-400/20 bg-ink-800/60 px-3 py-2">
          <Film className="h-4 w-4 shrink-0 text-gold-300" />
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-sand">{value}</span>
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-full p-1 text-ash transition-colors hover:bg-red-500/10 hover:text-red-300"
            title="Bỏ video"
            aria-label="Bỏ video"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div
          onDrop={onDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-3 text-center transition-all duration-300 ${
            dragOver
              ? "border-gold-400 bg-gold-400/[0.07]"
              : "border-gold-400/25 bg-ink-800/50 hover:border-gold-400/50 hover:bg-ink-800/80"
          }`}
        >
          {uploading ? (
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-sand">
                Đang tải lên… {progress}%
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                <div
                  className="h-full rounded-full bg-gold-400 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-sand">
              <UploadCloud className="h-4 w-4 text-gold-400" />
              <span className="text-sm">
                Kéo thả hoặc <span className="font-medium text-gold-300">chọn file video</span> để upload
              </span>
            </div>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={onSelect}
      />
    </div>
  );
}
