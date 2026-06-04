import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { BookOpen, PlayCircle, CheckCircle2, Award, Download } from "lucide-react";
import { CourseGridSkeleton } from "../../components/ui/Skeleton";
import Reveal from "../../components/ui/Reveal";

interface MyCourse {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  thumbnail?: string;
  totalVideos: number;
  watchedCount: number;
  completionPercent: number;
  continueVideoId: number | null;
  certificate?: { code: string; issuedAt: string } | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<MyCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ items: MyCourse[] }>("/courses/me/list")
      .then((res) => setItems(res.data.items ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const inProgress = items.filter((c) => c.watchedCount > 0 && c.completionPercent < 100);
  const completed = items.filter((c) => c.completionPercent === 100);
  const notStarted = items.filter((c) => c.watchedCount === 0);

  const stats = [
    { value: items.length, label: "Khóa học" },
    { value: inProgress.length, label: "Đang học" },
    { value: completed.length, label: "Hoàn thành" },
    { value: items.filter((c) => c.certificate).length, label: "Chứng chỉ" },
  ];

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="mb-10">
          <p className="kicker mb-3">Bảng điều khiển</p>
          <h1 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Xin chào,{" "}
            <span className="text-gold-gradient">{user?.fullName}</span>
          </h1>
          <p className="mt-3 text-sand">Tiếp tục hành trình học của bạn.</p>
        </div>

        {/* Stats */}
        {!loading && items.length > 0 && (
          <div className="mb-12 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/[0.06] sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-ink-950/70 px-5 py-6">
                <div className="font-mono text-3xl font-semibold text-gold-300">{s.value}</div>
                <div className="mt-1 text-xs uppercase tracking-widest text-ash">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <CourseGridSkeleton count={3} />
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-gold-400/10 bg-ink-900/60 py-20 text-center">
            <BookOpen className="mx-auto mb-4 h-14 w-14 text-gold-600/50" />
            <p className="text-ash">Chưa có khóa học nào trong hệ thống.</p>
          </div>
        ) : (
          <>
            {inProgress.length > 0 && (
              <Section title="Tiếp tục học" courses={inProgress} />
            )}
            {notStarted.length > 0 && (
              <Section title="Khám phá khóa học mới" courses={notStarted} />
            )}
            {completed.length > 0 && (
              <Section title="Đã hoàn thành" courses={completed} muted />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  courses,
  muted = false,
}: {
  title: string;
  courses: MyCourse[];
  muted?: boolean;
}) {
  return (
    <section className="mb-12">
      <h2 className="mb-5 font-display text-xl font-semibold text-cream">{title}</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c, i) => (
          <Reveal key={c.id} delay={(i % 3) * 80}>
            <MyCourseCard course={c} muted={muted} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function MyCourseCard({ course, muted }: { course: MyCourse; muted?: boolean }) {
  const continueHref = course.continueVideoId
    ? `/videos/${course.continueVideoId}`
    : `/courses/${course.id}`;
  return (
    <div
      className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift ${
        muted ? "opacity-90" : ""
      }`}
    >
      <Link to={continueHref} className="block">
        <div className="relative aspect-video overflow-hidden bg-ink-800">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="grid h-full w-full place-items-center">
              <BookOpen className="h-12 w-12 text-gold-600/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-transparent" />
          {course.completionPercent === 100 && (
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-pill bg-gold-grad px-2.5 py-1 text-xs font-semibold text-cocoa">
              <CheckCircle2 className="h-3 w-3" />
              Hoàn thành
            </div>
          )}
        </div>
        <div className="p-5">
          <h3 className="mb-3 line-clamp-2 font-display text-base font-semibold text-cream transition-colors group-hover:text-gold-200">
            {course.title}
          </h3>
          <div className="mb-2 flex items-center justify-between text-xs text-ash">
            <span className="flex items-center gap-1.5">
              <PlayCircle className="h-4 w-4 text-gold-400" />
              {`${course.watchedCount}/${course.totalVideos} bài`}
            </span>
            <span className="font-mono font-semibold text-gold-300">
              {course.completionPercent}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
            <div
              className="h-full rounded-full bg-gold-grad transition-all duration-700"
              style={{ width: `${course.completionPercent}%` }}
            />
          </div>
        </div>
      </Link>
      {course.certificate && (
        <div className="flex items-center justify-between border-t border-gold-400/10 bg-gold-400/[0.04] px-5 py-3">
          <div className="flex items-center gap-1.5 truncate text-xs text-gold-300">
            <Award className="h-3.5 w-3.5" />
            <span className="truncate font-mono">{course.certificate.code}</span>
          </div>
          <a
            href={`/api/certificates/${course.certificate.code}.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-gold-grad px-3 py-1 text-xs font-semibold text-cocoa transition-transform hover:scale-105"
          >
            <Download className="h-3 w-3" />
            Tải
          </a>
        </div>
      )}
    </div>
  );
}
