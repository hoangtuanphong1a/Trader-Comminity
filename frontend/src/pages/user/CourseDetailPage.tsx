import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { Course, LessonContentType } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import {
  PlayCircle,
  ChevronLeft,
  ListVideo,
  CheckCircle2,
  Lock,
  MessageCircle,
  FileText,
  FileType2,
  BookOpen,
  AlignLeft,
} from "lucide-react";
import ZaloQRModal from "../../components/common/ZaloQRModal";

/** Per-content-type label + icon for the lesson list, so video vs document vs reading lessons are distinguishable. */
const LESSON_TYPE: Record<LessonContentType, { label: string; Icon: typeof PlayCircle }> = {
  video: { label: "Video", Icon: PlayCircle },
  pdf: { label: "PDF", Icon: FileText },
  word: { label: "Word", Icon: FileType2 },
  markdown: { label: "Bài đọc", Icon: BookOpen },
  text: { label: "Văn bản", Icon: AlignLeft },
};

interface VideoWithProgress {
  id: number;
  title: string;
  description?: string;
  sortOrder: number;
  durationSec?: number | null;
  isFreePreview?: boolean;
  contentType?: LessonContentType;
  progress?: { watched: boolean; lastPosition: number; watchSeconds: number } | null;
}

type CourseDetail = Omit<Course, "videos"> & {
  videos?: VideoWithProgress[];
  progress?: { totalVideos: number; watchedCount: number; completionPercent: number } | null;
};

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showZalo, setShowZalo] = useState(false);

  useEffect(() => {
    api
      .get<CourseDetail>(`/courses/${id}`)
      .then((res) => setCourse(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center bg-ink-950">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold-400/30 border-t-gold-400" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="grid min-h-[60vh] place-items-center bg-ink-950 text-center">
        <div>
          <p className="font-display text-2xl text-cream">Không tìm thấy khóa học</p>
          <Link to={user ? "/dashboard" : "/"} className="btn-outline mt-6 text-sm">
            Quay lại
          </Link>
        </div>
      </div>
    );
  }

  const handleVideoClick = (video: VideoWithProgress) => {
    if (!user && !video.isFreePreview) {
      setShowZalo(true);
      return;
    }
    navigate(`/videos/${video.id}`);
  };

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <Link
          to={user ? "/dashboard" : "/"}
          className="mb-8 inline-flex items-center gap-1 text-sm text-sand transition-colors hover:text-cream"
        >
          <ChevronLeft className="h-4 w-4" />
          Quay lại
        </Link>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main */}
          <div className="lg:col-span-2">
            <div className="relative mb-7 aspect-video overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-800">
              {course.thumbnail ? (
                <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <PlayCircle className="h-20 w-20 text-gold-600/40" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/60 to-transparent" />
            </div>

            {course.category && <p className="kicker mb-3">{course.category.name}</p>}
            <h1 className="mb-5 font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
              {course.title}
            </h1>

            {course.progress && course.progress.totalVideos > 0 && (
              <div className="mb-6 max-w-md">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-sand">
                    {`Tiến độ: ${course.progress.watchedCount}/${course.progress.totalVideos} bài`}
                  </span>
                  <span className="font-mono font-semibold text-gold-300">
                    {course.progress.completionPercent}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink-700">
                  <div
                    className="h-full rounded-full bg-gold-grad transition-all duration-700"
                    style={{ width: `${course.progress.completionPercent}%` }}
                  />
                </div>
              </div>
            )}

            {course.description && (
              <p className="whitespace-pre-wrap leading-relaxed text-sand">{course.description}</p>
            )}
          </div>

          {/* Lesson list */}
          <div className="h-fit rounded-3xl border border-gold-400/12 bg-ink-900/70 p-5 lg:sticky lg:top-24">
            <div className="mb-4 flex items-center gap-2 font-display font-semibold text-cream">
              <ListVideo className="h-5 w-5 text-gold-400" />
              {`Danh sách bài học (${course.videos?.length ?? 0})`}
            </div>

            {!user && (
              <div className="mb-4 rounded-2xl border border-gold-400/20 bg-gold-400/5 p-3.5 text-sm text-sand">
                <Lock className="mr-1 inline h-4 w-4 text-gold-400" />
                Đăng nhập để xem toàn bộ. Bài có nhãn{" "}
                <span className="font-semibold text-gold-300">
                  Xem thử
                </span>{" "}
                có thể xem ngay.{" "}
                <button
                  onClick={() => setShowZalo(true)}
                  className="font-semibold text-gold-300 underline-offset-2 hover:underline"
                >
                  Liên hệ Zalo
                </button>
              </div>
            )}

            <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
              {course.videos?.map((video, idx) => {
                const watched = video.progress?.watched;
                const accessible = !!user || !!video.isFreePreview;
                const lessonType = LESSON_TYPE[video.contentType ?? "video"] ?? LESSON_TYPE.video;
                const TypeIcon = lessonType.Icon;
                return (
                  <button
                    key={video.id}
                    onClick={() => handleVideoClick(video)}
                    className={`group flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
                      watched
                        ? "border border-gold-400/20 bg-gold-400/[0.07]"
                        : "border border-transparent bg-ink-800/60 hover:border-gold-400/20 hover:bg-ink-800"
                    }`}
                  >
                    {watched ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-400" />
                    ) : !accessible ? (
                      <Lock className="h-5 w-5 shrink-0 text-ash" />
                    ) : (
                      <TypeIcon className="h-5 w-5 shrink-0 text-gold-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm text-cream transition-colors group-hover:text-gold-200">
                          <span className="font-mono text-ash">{String(idx + 1).padStart(2, "0")}</span>{" "}
                          {video.title}
                        </p>
                        <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-pill border border-gold-400/15 bg-ink-700/50 px-1.5 py-0.5 text-[10px] font-medium text-sand">
                          <TypeIcon className="h-3 w-3 text-gold-400" />
                          {lessonType.label}
                        </span>
                        {video.isFreePreview && (
                          <span className="shrink-0 rounded-pill bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-300">
                            Xem thử
                          </span>
                        )}
                      </div>
                      {video.description && (
                        <p className="truncate text-xs text-ash">{video.description}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {(!course.videos || course.videos.length === 0) && (
              <p className="py-8 text-center text-ash">Chưa có bài học nào</p>
            )}

            {!user && (
              <button onClick={() => setShowZalo(true)} className="btn-gold mt-4 w-full text-sm">
                <MessageCircle className="h-4 w-4" />
                Đăng ký học ngay
              </button>
            )}
          </div>
        </div>
      </div>

      <ZaloQRModal isOpen={showZalo} onClose={() => setShowZalo(false)} />
    </div>
  );
}
