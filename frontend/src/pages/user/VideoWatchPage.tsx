import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";
import { Video } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import { ChevronLeft, ChevronRight, CheckCircle2, Lock } from "lucide-react";
import LessonContent from "../../components/common/LessonContent";
import { toast } from "sonner";

const PROGRESS_SAVE_INTERVAL_MS = 15_000;

/** Short label per lesson content type, shown as a chip on the player. */
const LESSON_LABEL: Record<string, string> = {
  video: "Video",
  pdf: "PDF",
  word: "Word",
  markdown: "Bài đọc",
  text: "Văn bản",
};

export default function VideoWatchPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const positionRef = useRef(0);
  const watchedSinceLastSaveRef = useRef(0);
  const completedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setCompleted(false);
    completedRef.current = false;
    window.scrollTo({ top: 0 });
    api
      .get<Video>(`/videos/${id}`)
      .then((res) => {
        if (cancelled) return;
        setVideo(res.data);
        positionRef.current = res.data.progress?.lastPosition ?? 0;
        if (res.data.progress?.watched) {
          setCompleted(true);
          completedRef.current = true;
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const saveProgress = useCallback(
    async (markCompleted = false) => {
      if (!id || !user) return;
      const delta = watchedSinceLastSaveRef.current;
      if (delta === 0 && !markCompleted) return;
      watchedSinceLastSaveRef.current = 0;
      try {
        await api.post(`/videos/${id}/progress`, {
          lastPosition: positionRef.current,
          watchSeconds: delta,
          completed: markCompleted,
        });
      } catch {
        // silent fail — will retry next interval
      }
    },
    [id, user],
  );

  // Periodic save while page is open
  useEffect(() => {
    if (!user) return;
    const t = setInterval(() => {
      saveProgress(false);
    }, PROGRESS_SAVE_INTERVAL_MS);
    return () => {
      clearInterval(t);
      saveProgress(false);
    };
  }, [saveProgress, user]);

  const handleProgress = useCallback((sec: number) => {
    if (sec >= positionRef.current) {
      const advance = sec - positionRef.current;
      // Only count realistic forward playback (skip seeks > 10s)
      if (advance > 0 && advance < 10) {
        watchedSinceLastSaveRef.current += advance;
      }
      positionRef.current = sec;
    } else {
      positionRef.current = sec;
    }
  }, []);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setCompleted(true);
    saveProgress(true);
    toast.success("Bạn đã hoàn thành bài học này 🎉");
  }, [saveProgress]);

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center bg-ink-950">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-400/30 border-t-gold-400" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="grid min-h-[60vh] place-items-center bg-ink-950 text-center">
        <div>
          <p className="font-display text-2xl text-cream">Không tìm thấy video</p>
          <Link to="/dashboard" className="btn-outline mt-6 text-sm">
            Quay lại
          </Link>
        </div>
      </div>
    );
  }

  const startAt = video.progress?.lastPosition ?? 0;
  const isVideo = (video.contentType ?? "video") === "video";

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <Link
          to={`/courses/${video.courseId}`}
          className="mb-6 inline-flex items-center gap-1 text-sm text-sand transition-colors hover:text-cream"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Quay lại khóa học</span>
        </Link>

        <LessonContent
          video={video}
          startAt={startAt}
          onProgress={handleProgress}
          onComplete={handleComplete}
          watermark={user?.username}
        />

        {/* Non-video lessons complete via an explicit button. */}
        {user && !isVideo && !completed && (
          <button onClick={handleComplete} className="btn-gold mt-5 text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Đánh dấu đã hoàn thành
          </button>
        )}

        <div className="mt-7">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-tightest text-cream sm:text-3xl">
              {video.title}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-pill border border-gold-400/20 bg-ink-800/60 px-2.5 py-1 text-xs font-medium text-sand">
              {LESSON_LABEL[video.contentType ?? "video"] ?? "Video"}
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-pill border border-gold-400/30 bg-gold-400/10 px-2.5 py-1 text-xs font-semibold text-gold-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã xem
              </span>
            )}
          </div>
          {video.course && (
            <p className="mt-3 text-sm text-ash">
              Khóa học: <span className="text-sand">{video.course.title}</span>
            </p>
          )}
          {video.description && (
            <p className="mt-4 whitespace-pre-wrap leading-relaxed text-sand">{video.description}</p>
          )}
        </div>

        {/* Prev / next lesson navigation */}
        {video.nav && (video.nav.prev || video.nav.next) && (
          <div className="mt-10 flex items-center justify-between gap-3 border-t border-gold-400/10 pt-6">
            {video.nav.prev && (user || video.nav.prev.isFreePreview) ? (
              <Link to={`/videos/${video.nav.prev.id}`} className="btn-outline text-sm">
                <ChevronLeft className="h-4 w-4" />
                Bài trước
              </Link>
            ) : (
              <span />
            )}

            <span className="hidden shrink-0 font-mono text-xs text-ash sm:block">
              {`Bài ${video.nav.index + 1} / ${video.nav.total}`}
            </span>

            {video.nav.next ? (
              user || video.nav.next.isFreePreview ? (
                <Link
                  to={`/videos/${video.nav.next.id}`}
                  className="flex max-w-[62%] items-center gap-3 rounded-pill bg-gold-grad px-5 py-3 text-cocoa shadow-gold-sm transition-transform hover:scale-[1.02]"
                >
                  <span className="min-w-0 text-right">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide opacity-70">
                      Bài tiếp theo
                    </span>
                    <span className="block truncate text-sm font-semibold">{video.nav.next.title}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0" strokeWidth={2.4} />
                </Link>
              ) : (
                <Link to="/login" className="btn-outline text-sm">
                  <Lock className="h-4 w-4" />
                  Đăng nhập để học tiếp
                </Link>
              )
            ) : (
              <Link to={`/courses/${video.courseId}`} className="btn-outline text-sm">
                Hoàn thành — về khóa học
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
