import { useEffect, useState, type ReactNode } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Layers,
  MessageCircle,
  PlayCircle,
  Search,
  SearchX,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import api from "../../services/api";
import { Course, Category } from "../../types";
import Reveal from "../../components/ui/Reveal";
import { CourseGridSkeleton } from "../../components/ui/Skeleton";

/* ---------------------------------------------------------------- data ---- */

const PATH = [
  {
    no: "01",
    icon: Compass,
    title: "Định hướng",
    desc: "Hiểu cấu trúc thị trường, đọc biểu đồ và thiết lập tư duy giao dịch đúng ngay từ bài học đầu tiên.",
  },
  {
    no: "02",
    icon: Layers,
    title: "Phương pháp",
    desc: "Làm chủ Price Action, quản trị vốn và quy tắc vào lệnh để xây dựng một hệ thống của riêng bạn.",
  },
  {
    no: "03",
    icon: Target,
    title: "Thực chiến",
    desc: "Backtest có dữ liệu, vào lệnh kỷ luật và review từng giao dịch để hoàn thiện chiến lược.",
  },
  {
    no: "04",
    icon: TrendingUp,
    title: "Bền vững",
    desc: "Đồng hành cùng cộng đồng, giữ kỷ luật qua mọi điều kiện thị trường cho tới khi lợi nhuận ổn định.",
  },
];

const OUTCOMES = [
  "Đọc và phân tích biểu đồ giá theo phương pháp Price Action bài bản.",
  "Xây dựng kế hoạch giao dịch có quy tắc vào lệnh, chốt lời và cắt lỗ rõ ràng.",
  "Quản trị vốn và rủi ro theo tỉ lệ Risk : Reward để bảo vệ tài khoản.",
  "Thiết lập và backtest một hệ thống giao dịch phù hợp với cá tính của bạn.",
  "Rèn tâm lý và kỷ luật để hành động nhất quán qua mọi phiên thị trường.",
  "Ghi nhật ký giao dịch và review để liên tục cải thiện hiệu suất.",
];

const FAQ = [
  {
    q: "Khóa học 100X dành cho ai?",
    a: "Phù hợp cho cả người mới hoàn toàn lẫn nhà giao dịch đã có kinh nghiệm nhưng chưa có hệ thống ổn định. Lộ trình được sắp xếp theo cấp độ để bạn học từ nền tảng đến thực chiến.",
  },
  {
    q: "Tôi cần kiến thức nền trước khi bắt đầu không?",
    a: "Không bắt buộc. Khóa học bắt đầu từ con số 0, giải thích từng khái niệm rồi mới nâng dần độ khó. Bạn chỉ cần một tài khoản và tinh thần học nghiêm túc.",
  },
  {
    q: "Học xong bao lâu thì giao dịch có lãi?",
    a: "Không có mốc thời gian cố định — kết quả phụ thuộc vào sự luyện tập, kỷ luật và điều kiện thị trường của mỗi người. Nội dung mang tính giáo dục, không phải lời khuyên hay cam kết lợi nhuận.",
  },
  {
    q: "Tôi được hỗ trợ trong quá trình học không?",
    a: "Có. Sau khi tham gia qua Zalo, bạn được cấp tài khoản học chính chủ, vào cộng đồng hỏi đáp trực tiếp và nhận lịch các buổi live cập nhật.",
  },
  {
    q: "Bài giảng được học như thế nào?",
    a: "Toàn bộ là video on-demand, bạn học mọi lúc theo nhịp của mình và xem lại không giới hạn. Một số bài giảng mở miễn phí để bạn trải nghiệm trước khi quyết định.",
  },
];

const DISCLAIMER = "Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.";

/* ----------------------------------------------------------- component ---- */

export default function CoursesPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [totalCourses, setTotalCourses] = useState(0);
  const [resultTotal, setResultTotal] = useState(0);

  useEffect(() => {
    api
      .get<Category[]>("/categories")
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  // Debounce the search box so we don't fire a request on every keystroke.
  useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("pageSize", "50");
    if (activeCategory) params.set("categoryId", String(activeCategory));
    if (query) params.set("search", query);
    api
      .get(`/courses?${params}`)
      .then((res) => {
        const items = Array.isArray(res.data) ? res.data : res.data?.items ?? [];
        setCourses(items);
        const total = res.data?.pagination?.total ?? items.length;
        setResultTotal(total);
        // Keep the hero stat showing the full catalog size (no active filter).
        if (activeCategory === null && !query) {
          setTotalCourses(total);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeCategory, query]);

  const stats = [
    { value: `${totalCourses || 0}+`, label: "Khóa học" },
    { value: "120+", label: "Bài giảng" },
    { value: "1.2K+", label: "Học viên" },
    { value: "4.9★", label: "Đánh giá" },
  ];

  return (
    <div className="relative overflow-x-clip">
      {/* ============================== HERO ============================== */}
      <section className="grain relative overflow-hidden px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
        <div className="absolute inset-0 bg-radial-gold" aria-hidden />
        <div
          className="absolute -right-24 top-28 h-80 w-80 animate-float rounded-full bg-gold-500/10 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -left-20 top-72 h-72 w-72 animate-float rounded-full bg-gold-700/10 blur-3xl"
          style={{ animationDelay: "1.5s" }}
          aria-hidden
        />

        <div className="relative mx-auto max-w-5xl text-center">
          <span
            className="kicker inline-flex animate-fade-up items-center gap-2 rounded-pill border border-gold-400/25 bg-gold-400/5 px-4 py-1.5"
            style={{ animationDelay: "60ms" }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Khóa học flagship · 100X
          </span>

          <h1
            className="mt-7 animate-fade-up font-display text-[2.7rem] font-extrabold leading-[1.05] tracking-tightest text-cream sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "140ms" }}
          >
            Khóa học giúp bạn
            <br />
            giao dịch{" "}
            <span className="text-gold-gradient">
              có hệ thống
            </span>
            .
          </h1>

          <p
            className="mx-auto mt-7 max-w-2xl animate-fade-up text-base leading-relaxed text-sand sm:text-lg"
            style={{ animationDelay: "240ms" }}
          >
            Toàn bộ chương trình 100X được thiết kế theo cấp độ — từ nền tảng đọc biểu đồ đến chiến lược thực chiến và quản trị vốn. Học theo nhịp của bạn, đồng hành cùng một cộng đồng nghiêm túc.
          </p>

          <div
            className="mt-10 flex animate-fade-up flex-col items-center justify-center gap-4 sm:flex-row"
            style={{ animationDelay: "340ms" }}
          >
            <button onClick={openZalo} className="btn-gold w-full text-base sm:w-auto">
              <MessageCircle className="h-5 w-5" />
              Nhận tài khoản qua Zalo
            </button>
            <a href="#path" className="btn-outline w-full text-base sm:w-auto">
              Xem lộ trình
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <p
            className="mt-5 animate-fade-up text-xs text-ash"
            style={{ animationDelay: "380ms" }}
          >
            {DISCLAIMER}
          </p>

          {/* Hero stats */}
          <div
            className="mx-auto mt-16 grid max-w-3xl animate-fade-up grid-cols-2 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/[0.06] sm:grid-cols-4"
            style={{ animationDelay: "440ms" }}
          >
            {stats.map((s) => (
              <div key={s.label} className="bg-ink-950/70 px-4 py-6">
                <div className="font-mono text-2xl font-semibold text-gold-300 sm:text-3xl">
                  {s.value}
                </div>
                <div className="mt-1 text-xs uppercase tracking-widest text-ash">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= COURSES ============================ */}
      <section
        id="courses"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8"
      >
        <Reveal className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="kicker mb-3">Danh mục khóa học</p>
            <h2 className="max-w-xl font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Chọn khóa học, mở khóa lộ trình
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ash">
            Lọc theo chủ đề bạn quan tâm. Mỗi khóa học là một chặng trong hành trình 100X.
          </p>
        </Reveal>

        <Reveal className="mb-10 space-y-6">
          {/* Search box */}
          <div className="relative max-w-xl">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-400/70"
              aria-hidden
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khóa học theo tên hoặc chủ đề…"
              aria-label="Tìm kiếm khóa học"
              className="w-full rounded-pill border border-gold-400/15 bg-ink-900/60 py-3 pl-11 pr-11 text-sm text-cream outline-none transition-colors placeholder:text-ash focus:border-gold-400/50 focus:bg-ink-900"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ash transition-colors hover:bg-gold-400/10 hover:text-cream"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category filters */}
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2.5">
              <FilterPill
                active={activeCategory === null}
                onClick={() => setActiveCategory(null)}
              >
                Tất cả
              </FilterPill>
              {categories.map((c) => (
                <FilterPill
                  key={c.id}
                  active={activeCategory === c.id}
                  onClick={() => setActiveCategory(c.id)}
                >
                  {c.name}
                  {typeof c._count?.courses === "number" && (
                    <span className="ml-1.5 opacity-60">{c._count.courses}</span>
                  )}
                </FilterPill>
              ))}
            </div>
          )}

          {/* Result count */}
          {!loading && (
            <p className="text-sm text-ash">
              {query ? (
                <>
                  <span className="font-semibold text-gold-300">{resultTotal}</span>{" "}
                  kết quả cho “<span className="text-cream">{query}</span>”
                </>
              ) : (
                <>
                  <span className="font-semibold text-gold-300">{resultTotal}</span>{" "}
                  khóa học
                </>
              )}
            </p>
          )}
        </Reveal>

        {loading ? (
          <CourseGridSkeleton count={6} />
        ) : courses.length === 0 ? (
          <div className="rounded-3xl border border-gold-400/10 bg-ink-900/60 py-20 text-center">
            {query ? (
              <>
                <SearchX className="mx-auto mb-4 h-14 w-14 text-gold-600/50" />
                <p className="font-display text-xl font-semibold text-cream">
                  Không tìm thấy khóa học cho “{query}”
                </p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-ash">
                  Thử từ khóa khác, hoặc xóa bộ lọc để xem toàn bộ khóa học.
                </p>
                <button
                  onClick={() => {
                    setSearch("");
                    setActiveCategory(null);
                  }}
                  className="btn-outline mx-auto mt-6 text-sm"
                >
                  <X className="h-4 w-4" />
                  Xóa tìm kiếm
                </button>
              </>
            ) : (
              <>
                <BookOpen className="mx-auto mb-4 h-14 w-14 text-gold-600/50" />
                <p className="font-display text-xl font-semibold text-cream">
                  Chưa có khóa học trong mục này
                </p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-ash">
                  Thử chọn một danh mục khác, hoặc liên hệ qua Zalo để được tư vấn lộ trình phù hợp.
                </p>
                <button onClick={openZalo} className="btn-outline mx-auto mt-6 text-sm">
                  <MessageCircle className="h-4 w-4" />
                  Tư vấn qua Zalo
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course, i) => (
              <Reveal key={course.id} delay={(i % 3) * 90}>
                <CourseCard course={course} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ============================== PATH ============================== */}
      <section
        id="path"
        className="relative scroll-mt-24 border-y border-gold-400/10 bg-ink-900/40"
      >
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-14 max-w-2xl">
            <p className="kicker mb-3">Lộ trình 4 bước</p>
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Từ người mới đến nhà giao dịch{" "}
              <span className="text-gold-gradient">
                kỷ luật
              </span>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-sand">
              Mỗi bước xây trên nền tảng của bước trước. Bạn không nhảy cóc — bạn tiến chắc.
            </p>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PATH.map((step, i) => (
              <Reveal key={step.no} delay={(i % 4) * 90}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-950 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                  <div className="absolute right-6 top-4 font-display text-7xl font-extrabold text-gold-400/10 transition-colors duration-500 group-hover:text-gold-400/20">
                    {step.no}
                  </div>
                  <div className="relative">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/5 text-gold-300">
                      <step.icon className="h-6 w-6" />
                    </span>
                    <h3 className="mt-6 font-display text-2xl font-semibold text-cream">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-sand">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ OUTCOMES =========================== */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className="kicker mb-3">Kết quả</p>
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Bạn sẽ học được gì
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-sand">
              Không phải các tín hiệu ăn liền, mà là một bộ kỹ năng nền tảng giúp bạn tự tin đứng vững trên thị trường.
            </p>
            <div className="mt-9">
              <button onClick={openZalo} className="btn-gold text-base">
                <MessageCircle className="h-5 w-5" />
                Bắt đầu học ngay
              </button>
              <p className="mt-4 text-xs text-ash">{DISCLAIMER}</p>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {OUTCOMES.map((item, i) => (
              <Reveal key={item} delay={(i % 2) * 90}>
                <div className="flex h-full items-start gap-4 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6 transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-400/25 bg-gold-400/5 text-gold-300">
                    <Check className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <p className="text-[15px] leading-relaxed text-cream/90">
                    {item}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== FAQ ============================== */}
      <section
        id="faq"
        className="relative scroll-mt-24 border-y border-gold-400/10 bg-ink-900/40"
      >
        <div className="mx-auto max-w-3xl px-5 py-24 sm:px-8">
          <Reveal className="mb-12 text-center">
            <p className="kicker mb-3">Câu hỏi thường gặp</p>
            <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
              Vẫn còn băn khoăn?
            </h2>
          </Reveal>

          <div className="space-y-4">
            {FAQ.map((item, i) => (
              <Reveal key={item.q} delay={(i % 3) * 70}>
                <details className="group rounded-3xl border border-gold-400/12 bg-ink-950 p-6 transition-colors duration-300 hover:border-gold-400/30 open:border-gold-400/40 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left">
                    <span className="font-display text-lg font-semibold text-cream">
                      {item.q}
                    </span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold-400/25 bg-gold-400/5 text-gold-300 transition-transform duration-300 group-open:rotate-45">
                      <span className="text-lg leading-none" aria-hidden>
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-4 text-[15px] leading-relaxed text-sand">
                    {item.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ CTA BAND =========================== */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal>
          <div className="grain relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-gradient-to-br from-ink-800 to-ink-950 p-8 sm:p-14">
            <div className="absolute inset-0 bg-radial-gold" aria-hidden />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="kicker mb-3">Sẵn sàng bắt đầu</p>
                <h2 className="font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                  Mở khóa toàn bộ lộ trình{" "}
                  <span className="text-gold-gradient">100X</span>{" "}
                  ngay hôm nay.
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-sand">
                  Nhắn Zalo để được cấp tài khoản học chính chủ và vào cộng đồng đồng hành cùng bạn.
                </p>
                <p className="mt-4 text-xs text-ash">{DISCLAIMER}</p>
              </div>
              <button onClick={openZalo} className="btn-gold shrink-0 text-base">
                <MessageCircle className="h-5 w-5" />
                Tham gia qua Zalo
              </button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

/* ---------------------------- Sub-components ---------------------------- */

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-pill border px-4 py-2 text-sm font-medium transition-all duration-300 ${
        active
          ? "border-gold-400 bg-gold-grad text-cocoa shadow-gold-sm"
          : "border-gold-400/15 bg-ink-900/60 text-sand hover:border-gold-400/40 hover:text-cream"
      }`}
    >
      {children}
    </button>
  );
}

function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      to={`/courses/${course.id}`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 text-left transition-all duration-500 hover:-translate-y-1.5 hover:border-gold-400/40 hover:shadow-lift"
    >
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
        {course.category && (
          <span className="absolute left-4 top-4 rounded-pill border border-gold-400/30 bg-ink-950/70 px-3 py-1 text-xs font-medium text-gold-300 backdrop-blur">
            {course.category.name}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="line-clamp-2 font-display text-xl font-semibold leading-snug text-cream transition-colors duration-300 group-hover:text-gold-200">
          {course.title}
        </h3>
        <p className="mt-2.5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-ash">
          {course.description}
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-gold-400/10 pt-4">
          <span className="flex items-center gap-2 text-sm text-sand">
            <PlayCircle className="h-4 w-4 text-gold-400" />
            {`${course._count?.videos || 0} bài học`}
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold text-gold-300 transition-transform duration-300 group-hover:translate-x-1">
            Xem
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
          </span>
        </div>
      </div>
    </Link>
  );
}
