import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FileText, Download, FileType2 } from "lucide-react";
import type { Components } from "react-markdown";
import VideoPlayer from "./VideoPlayer";
import type { Video } from "../../types";

interface Props {
  video: Video;
  startAt: number;
  onProgress: (sec: number) => void;
  onComplete: () => void;
  watermark?: string;
}

/** Tailwind-styled markdown elements (no @tailwindcss/typography dependency). */
const md: Components = {
  h1: ({ children }) => (
    <h1 className="mb-3 mt-6 font-display text-2xl font-semibold tracking-tightest text-cream">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-6 font-display text-xl font-semibold tracking-tightest text-cream">{children}</h2>
  ),
  h3: ({ children }) => <h3 className="mb-2 mt-4 font-display text-lg font-semibold text-cream">{children}</h3>,
  p: ({ children }) => <p className="my-3 leading-relaxed text-sand">{children}</p>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 pl-6 text-sand">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 pl-6 text-sand">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-gold-300 underline underline-offset-2 hover:text-gold-200">
      {children}
    </a>
  ),
  strong: ({ children }) => <strong className="font-semibold text-cream">{children}</strong>,
  em: ({ children }) => <em className="italic text-sand">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-gold-400/40 pl-4 italic text-ash">{children}</blockquote>
  ),
  code: ({ children, className }) =>
    className?.includes("language-") ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-sm text-gold-200">{children}</code>
    ),
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-xl border border-gold-400/10 bg-ink-950 p-4 font-mono text-sm text-sand">
      {children}
    </pre>
  ),
  hr: () => <hr className="my-6 border-gold-400/15" />,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm text-sand">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-gold-400/15 bg-ink-800/60 px-3 py-2 text-left font-semibold text-cream">{children}</th>
  ),
  td: ({ children }) => <td className="border border-gold-400/10 px-3 py-2">{children}</td>,
};

function DocCard({
  icon: Icon,
  label,
  url,
  note,
}: {
  icon: typeof FileText;
  label: string;
  url: string;
  note?: string;
}) {
  return (
    <div className="rounded-3xl border border-gold-400/15 bg-ink-900/70 p-8 text-center">
      <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/[0.06] text-gold-300">
        <Icon className="h-8 w-8" />
      </span>
      <p className="mb-1 font-display text-lg font-semibold text-cream">{label}</p>
      {note && <p className="mb-5 text-sm text-ash">{note}</p>}
      <a href={url} target="_blank" rel="noopener noreferrer" className="btn-gold mx-auto text-sm">
        <Download className="h-4 w-4" />
        Mở / Tải tài liệu
      </a>
    </div>
  );
}

/** Renders a lesson by its content type: video, PDF, Word, Markdown or plain text. */
export default function LessonContent({ video, startAt, onProgress, onComplete, watermark }: Props) {
  const type = video.contentType ?? "video";
  const url = video.playback?.playbackUrl || video.videoUrl || "";

  if (type === "video") {
    return (
      <VideoPlayer
        url={url}
        provider={video.playback?.provider ?? video.provider}
        startAt={startAt}
        onProgress={onProgress}
        onComplete={onComplete}
        watermark={watermark}
      />
    );
  }

  if (type === "pdf") {
    return (
      <div className="overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900/70">
        <iframe src={url} title={video.title} className="h-[70vh] w-full bg-white" />
        <div className="flex items-center justify-between gap-3 border-t border-gold-400/10 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-xs text-ash">
            <FileText className="h-4 w-4 text-gold-400" /> Tài liệu PDF
          </span>
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn-outline text-xs">
            <Download className="h-3.5 w-3.5" />
            Tải PDF
          </a>
        </div>
      </div>
    );
  }

  if (type === "word") {
    return (
      <DocCard
        icon={FileType2}
        label="Tài liệu Word"
        url={url}
        note="Trình duyệt không xem trực tiếp .doc/.docx — bấm để tải về."
      />
    );
  }

  // markdown / text
  return (
    <article className="rounded-3xl border border-gold-400/15 bg-ink-900/70 px-6 py-6 sm:px-8 sm:py-8">
      {type === "markdown" ? (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={md}>
          {video.contentText ?? ""}
        </ReactMarkdown>
      ) : (
        <pre className="whitespace-pre-wrap break-words font-sans leading-relaxed text-sand">
          {video.contentText ?? ""}
        </pre>
      )}
    </article>
  );
}
