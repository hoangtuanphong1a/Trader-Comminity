import { useRef, useState } from "react";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/errorMessage";

interface Props {
  value?: string;
  onChange: (url: string) => void;
}

export default function ThumbnailUploader({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Chỉ chấp nhận file ảnh");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ url: string; bytes: number }>(
        "/admin/uploads/thumbnail",
        fd,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      onChange(res.data.url);
      toast.success("Tải ảnh thành công");
    } catch (err) {
      toast.error(getErrorMessage(err, "Tải ảnh thất bại"));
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
      <label className="mb-2 block font-mono text-xs uppercase tracking-widest text-ash">
        Ảnh thumbnail
      </label>
      {value ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt="Ảnh thumbnail đã chọn"
            className="max-h-40 rounded-2xl border border-gold-400/25 shadow-gold-sm"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-cream transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
            title="Bỏ ảnh"
            aria-label="Bỏ ảnh"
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
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-300 ${
            dragOver
              ? "border-gold-400 bg-gold-400/[0.07]"
              : "border-gold-400/30 bg-ink-800/50 hover:border-gold-400/60 hover:bg-ink-800/80"
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-sand">
              <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-gold-400" />
              <span className="font-mono text-xs uppercase tracking-widest">
                Đang tải lên...
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-sand">
              <Upload className="h-6 w-6 text-gold-400" />
              <p className="text-sm">
                Kéo thả ảnh vào đây hoặc{" "}
                <span className="font-medium text-gold-300">chọn file</span>
              </p>
              <p className="text-xs text-ash">PNG / JPG / WEBP — tự resize về 1280×720</p>
            </div>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={onSelect}
      />
      <div className="mt-1 flex items-center gap-1 text-xs text-ash">
        <ImageIcon className="h-3 w-3" />
        <span>Hoặc dán URL ảnh trực tiếp</span>
      </div>
      <input
        type="url"
        placeholder="https://..."
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-gold-400/15 bg-ink-800 px-3 py-2 text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
      />
    </div>
  );
}
