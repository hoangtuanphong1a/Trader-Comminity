import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  PlayCircle,
  BookOpen,
  ShieldCheck,
  Users,
  Quote,
  Compass,
  Layers,
  Target,
  MessageCircle,
  TrendingUp,
  Search,
  SearchX,
  X,
} from "lucide-react";
import api from "../../services/api";
import { Course, Category } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import ZaloQRModal from "../../components/common/ZaloQRModal";
import { Skeleton, CourseGridSkeleton } from "../../components/ui/Skeleton";
import { LogoMark } from "../../components/ui/Logo";
import Reveal from "../../components/ui/Reveal";
import SectionRail, { type RailSection } from "../../components/ui/SectionRail";
import PublicNav from "../../components/layout/PublicNav";
import SiteFooter from "../../components/layout/SiteFooter";

const MARQUEE = [
  "Price Action",
  "Quản trị vốn",
  "Tâm lý giao dịch",
  "Backtest",
  "Phân tích kỹ thuật",
  "Risk : Reward",
  "Kỷ luật",
  "Hệ thống",
];

const PATH = [
  {
    no: "01",
    icon: Compass,
    title: "Nền tảng",
    desc: "Hiểu thị trường, đọc biểu đồ và xây tư duy giao dịch đúng từ bài học đầu tiên.",
  },
  {
    no: "02",
    icon: Layers,
    title: "Chiến lược",
    desc: "Làm chủ phương pháp, quản trị vốn và xây dựng hệ thống giao dịch của riêng bạn.",
  },
  {
    no: "03",
    icon: Target,
    title: "Thực chiến",
    desc: "Backtest, vào lệnh kỷ luật và đồng hành cùng cộng đồng cho đến khi có lợi nhuận ổn định.",
  },
];

const PROOF = [
  {
    quote: "Lộ trình rõ ràng, mình từ người mất tiền liên tục đã biết quản trị vốn và giao dịch có hệ thống.",
    name: "Minh Quân",
    role: "Học viên khoá Price Action",
  },
  {
    quote: "Bài giảng video cô đọng, dễ áp dụng. Cộng đồng hỗ trợ nhiệt tình, hỏi là có người trả lời.",
    name: "Thu Hà",
    role: "Nhà giao dịch bán thời gian",
  },
  {
    quote: "Điều mình thích nhất là sự kỷ luật được rèn qua từng buổi. Tư duy thay đổi hoàn toàn.",
    name: "Đức Anh",
    role: "Học viên khoá 100X",
  },
];

const RAIL = [
  { id: "hero", no: "01", label: "Mở đầu" },
  { id: "courses", no: "02", label: "Khóa học" },
  { id: "path", no: "03", label: "Lộ trình" },
  { id: "community", no: "04", label: "Cộng đồng" },
  { id: "proof", no: "05", label: "Chứng thực" },
];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [totalCourses, setTotalCourses] = useState(0);
  const [resultTotal, setResultTotal] = useState(0);
  const [showZalo, setShowZalo] = useState(false);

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
        // Hero stat shows the full catalog size (only when nothing is filtered).
        if (activeCategory === null && !query) {
          setTotalCourses(total);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeCategory, query]);

  const openZalo = () => setShowZalo(true);

  const railSections: RailSection[] = RAIL.map((s) => ({
    id: s.id,
    no: s.no,
    label: s.label,
  }));

  const stats = [
    { value: `${totalCourses || 0}+`, label: "Khóa học" },
    { value: "120+", label: "Bài giảng" },
    { value: "1.2K+", label: "Học viên" },
    { value: "4.9★", label: "Đánh giá" },
  ];

  /* ---------- Category tabs (mono, editorial) ---------- */
  const categoryTabs = categories.length > 0 && (
    <div className="mb-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-b border-gold-400/10 pb-3">
      <MonoTab active={activeCategory === null} onClick={() => setActiveCategory(null)}>
        Tất cả
      </MonoTab>
      {categories.map((c) => (
        <MonoTab
          key={c.id}
          active={activeCategory === c.id}
          onClick={() => setActiveCategory(c.id)}
        >
          {c.name}
          {typeof c._count?.courses === "number" && (
            <span className="ml-1.5 opacity-50">{c._count.courses}</span>
          )}
        </MonoTab>
      ))}
    </div>
  );

  /* ---------- Search box (shared by both views) ---------- */
  const searchBox = (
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
  );

  const resultCountLine = !loading && (
    <p className="text-sm text-ash">
      {query ? (
        <>
          <span className="font-semibold text-gold-300">{resultTotal}</span> kết quả
          cho “<span className="text-cream">{query}</span>”
        </>
      ) : (
        <>
          <span className="font-semibold text-gold-300">{resultTotal}</span> khóa học
        </>
      )}
    </p>
  );

  /* ---------- Logged-in: compact grid catalog under the global Header ---------- */
  if (user) {
    return (
      <div className="min-h-screen bg-ink-950">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <p className="kicker mb-3">Thư viện</p>
          <h1 className="mb-2 font-display text-4xl font-semibold tracking-tightest text-cream">
            Khóa học của bạn
          </h1>
          <p className="mb-10 text-sand">Chọn một khóa học để tiếp tục hành trình.</p>

          <div className="mb-10 space-y-6">
            {searchBox}
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                <FilterPill active={activeCategory === null} onClick={() => setActiveCategory(null)}>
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
            {resultCountLine}
          </div>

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
                  <p className="text-ash">Chưa có khóa học nào trong mục này.</p>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, i) => (
                <Reveal key={course.id} delay={(i % 3) * 90}>
                  <CourseCard course={course} onClick={() => navigate(`/courses/${course.id}`)} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
        <ZaloQRModal isOpen={showZalo} onClose={() => setShowZalo(false)} />
      </div>
    );
  }

  /* ---------- Public landing — "Obsidian Editorial" ---------- */
  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-ink-950">
      <PublicNav onRegister={openZalo} />
      <SectionRail sections={railSections} />

      {/* ============ 01 · HERO ============ */}
      <section id="hero" className="grain relative scroll-mt-24 overflow-hidden">
        <div className="absolute inset-0 bg-radial-gold" aria-hidden />
        <div
          className="absolute -left-28 top-1/4 h-80 w-80 animate-float rounded-full bg-gold-600/10 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute right-0 top-12 h-72 w-72 animate-float rounded-full bg-gold-500/10 blur-3xl"
          style={{ animationDelay: "1.4s" }}
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-36 sm:px-8 sm:pt-44">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* LEFT — copy */}
            <div className="lg:col-span-6">
              <div
                className="mb-7 inline-flex animate-fade-up items-center gap-2.5 rounded-pill border border-gold-400/20 bg-gold-400/[0.06] px-4 py-1.5"
                style={{ animationDelay: "40ms" }}
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400/70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
                </span>
                <span className="kicker">Học viện · Cộng đồng trading</span>
              </div>

              <h1
                className="animate-fade-up font-display font-extrabold leading-[1.02] tracking-tightest text-cream"
                style={{ animationDelay: "120ms" }}
              >
                <span className="block text-5xl sm:text-6xl lg:text-7xl">
                  Làm chủ{" "}
                  <span className="text-gold-gradient">thị trường</span>
                </span>
                <span className="mt-1 block text-5xl sm:text-6xl lg:text-7xl">
                  từ con số{" "}
                  <span className="text-gold-gradient">0</span>
                  <span className="text-gold-400">.</span>
                </span>
              </h1>

              <p
                className="mt-7 max-w-xl animate-fade-up text-base leading-relaxed text-sand sm:text-lg"
                style={{ animationDelay: "220ms" }}
              >
                Hệ thống bài giảng video bài bản, lộ trình rõ ràng và một cộng đồng đồng hành — giúp bạn giao dịch có kỷ luật và bền vững.
              </p>

              <div
                className="mt-9 flex animate-fade-up flex-col gap-4 sm:flex-row"
                style={{ animationDelay: "320ms" }}
              >
                <button onClick={openZalo} className="btn-gold text-base">
                  <MessageCircle className="h-5 w-5" />
                  Tham gia qua Zalo
                </button>
                <a href="#courses" className="btn-outline text-base">
                  Xem khóa học
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div
                className="mt-8 flex animate-fade-up flex-wrap items-center gap-x-6 gap-y-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-ash"
                style={{ animationDelay: "420ms" }}
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold-400" /> Cấp chứng chỉ
                </span>
                <span className="flex items-center gap-2">
                  <PlayCircle className="h-3.5 w-3.5 text-gold-400" /> Video bài bản
                </span>
                <span className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-gold-400" /> Cộng đồng Zalo
                </span>
              </div>
            </div>

            {/* RIGHT — equity-curve visual */}
            <div
              className="relative animate-fade-up lg:col-span-6"
              style={{ animationDelay: "300ms" }}
            >
              <div className="absolute -inset-6 bg-radial-gold opacity-70 blur-2xl" aria-hidden />
              <div className="grain relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-gradient-to-br from-ink-800/80 to-ink-950/90 p-6 shadow-lift backdrop-blur-xl sm:p-7">
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-ash">
                      Đường tăng trưởng
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-cream">
                      +128<span className="text-gold-400">%</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-pill border border-gold-400/25 bg-gold-400/10 px-3 py-1 font-mono text-[11px] text-gold-300">
                    <TrendingUp className="h-3.5 w-3.5" /> 2026
                  </span>
                </div>

                <svg viewBox="0 0 360 190" fill="none" className="w-full" aria-hidden>
                  <defs>
                    <linearGradient id="heroArea" x1="0" y1="0" x2="0" y2="190" gradientUnits="userSpaceOnUse">
                      <stop className="chart-area-0" offset="0" stopColor="#e1c37c" stopOpacity="0.32" />
                      <stop offset="1" stopColor="#e1c37c" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="heroLine" x1="0" y1="190" x2="360" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0" stopColor="#8a6d2c" />
                      <stop className="chart-line-1" offset="0.55" stopColor="#e1c37c" />
                      <stop className="chart-line-2" offset="1" stopColor="#f6eccf" />
                    </linearGradient>
                  </defs>
                  {[44, 92, 140].map((y) => (
                    <line key={y} className="chart-grid" x1="0" y1={y} x2="360" y2={y} stroke="#e1c37c" strokeOpacity="0.08" strokeWidth="1" />
                  ))}
                  <path
                    d="M0,158 L34,146 L64,153 L94,124 L124,134 L156,102 L186,114 L216,76 L246,90 L276,52 L306,62 L338,28 L352,22 L360,20 L360,190 L0,190 Z"
                    fill="url(#heroArea)"
                  />
                  <path
                    d="M0,158 L34,146 L64,153 L94,124 L124,134 L156,102 L186,114 L216,76 L246,90 L276,52 L306,62 L338,28 L352,22 L360,20"
                    stroke="url(#heroLine)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="animate-draw"
                    style={{ strokeDasharray: 1200 }}
                  />
                  <circle className="chart-tip-halo animate-pulse" cx="352" cy="22" r="7" fill="#e1c37c" fillOpacity="0.25" />
                  <circle className="chart-tip" cx="352" cy="22" r="4" fill="#f6eccf" />
                </svg>

                <div className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-gold-400/10 bg-gold-400/[0.05]">
                  {[
                    { id: "winrate", k: "Tỷ lệ thắng", v: "68%" },
                    { id: "rr", k: "R : R", v: "1 : 3" },
                    { id: "lessons", k: "Bài giảng", v: "120+" },
                  ].map((m) => (
                    <div key={m.id} className="bg-ink-950/60 px-3 py-3 text-center">
                      <div className="font-mono text-base font-semibold tabular-nums text-gold-200">
                        {m.v}
                      </div>
                      <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ash">
                        {m.k}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* floating chips */}
              <div
                className="absolute -left-3 top-20 hidden animate-float rounded-2xl border border-gold-400/20 bg-ink-900/80 px-4 py-2.5 shadow-lift backdrop-blur-md sm:block"
                style={{ animationDelay: "0.8s" }}
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-ash">Kỷ luật</p>
                <p className="font-display text-xl font-semibold text-cream">100%</p>
              </div>
              <div
                className="absolute -right-3 bottom-16 hidden animate-float items-center gap-2 rounded-pill border border-gold-400/20 bg-ink-900/80 px-3.5 py-2 shadow-lift backdrop-blur-md sm:flex"
                style={{ animationDelay: "1.6s" }}
              >
                <span className="text-gold-400">★</span>
                <span className="font-display text-sm font-semibold text-cream">4.9</span>
                <span className="font-mono text-[9px] uppercase tracking-widest text-ash">/ 5</span>
              </div>
            </div>
          </div>

          {/* Giant instrument-panel stats on a hairline baseline */}
          <div
            className="mt-20 grid animate-fade-up grid-cols-2 border-t border-gold-400/15 sm:grid-cols-4"
            style={{ animationDelay: "520ms" }}
          >
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`px-1 py-7 sm:px-5 ${
                  i > 0 ? "border-gold-400/12 sm:border-l" : ""
                } ${i === 2 ? "border-t border-gold-400/12 sm:border-t-0" : ""} ${
                  i === 3 ? "border-t border-l border-gold-400/12 sm:border-t-0" : ""
                }`}
              >
                <div className="font-mono text-4xl font-semibold tabular-nums text-cream lg:text-5xl">
                  {s.value}
                </div>
                <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-ash">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ TICKER TAPE ============ */}
      <div className="relative overflow-hidden border-y border-gold-400/10 bg-ink-900/40 py-4">
        <div className="marquee-mask overflow-hidden">
          <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
            {[...MARQUEE, ...MARQUEE, ...MARQUEE].map((word, i) => (
              <span key={i} className="flex items-center gap-8">
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-sand/55">
                  {word}
                </span>
                <span className="text-gold-500/50">/</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ============ 02 · COURSES (horizontal rail) ============ */}
      <section id="courses" className="relative scroll-mt-24 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="mb-10 flex items-end justify-between gap-6">
            <div className="flex items-start gap-5">
              <span className="pt-2 font-mono text-sm text-gold-400/70">02</span>
              <div>
                <p className="kicker mb-3">Thư viện khóa học</p>
                <h2 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-5xl">
                  Chọn khóa học,
                  <br />
                  bắt đầu hành trình
                </h2>
              </div>
            </div>
            <p className="hidden max-w-xs text-sm leading-relaxed text-ash lg:block">
              Nội dung sắp xếp theo cấp độ. Kéo ngang để xem thêm — bài giảng miễn phí có sẵn trước khi bạn quyết định.
            </p>
          </Reveal>

          <div className="mb-8 max-w-xl">{searchBox}</div>
          {categoryTabs}

          {loading ? (
            <div className="no-scrollbar flex gap-5 overflow-hidden">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[300px] shrink-0 sm:w-[340px]">
                  <Skeleton className="aspect-[4/3] rounded-[26px]" />
                  <div className="space-y-3 px-1 pt-5">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-3xl border border-gold-400/10 bg-ink-900/60 py-20 text-center">
              {query ? (
                <>
                  <SearchX className="mx-auto mb-4 h-14 w-14 text-gold-600/50" />
                  <p className="font-display text-xl font-semibold text-cream">
                    Không tìm thấy khóa học cho “{query}”
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-ash">
                    Thử từ khóa khác để xem các khóa học liên quan.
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
                  <p className="text-ash">Chưa có khóa học nào trong mục này.</p>
                </>
              )}
            </div>
          ) : (
            <div className="rail-mask">
              <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
                {courses.map((course, i) => (
                  <CourseRailCard
                    key={course.id}
                    index={i}
                    course={course}
                    onClick={() => navigate(`/courses/${course.id}`)}
                  />
                ))}
                <button
                  onClick={openZalo}
                  className="group grid w-[220px] shrink-0 snap-start place-items-center rounded-[26px] border border-dashed border-gold-400/25 text-center transition-colors hover:border-gold-400/60 hover:bg-gold-400/[0.04]"
                >
                  <span className="px-6">
                    <ArrowUpRight
                      className="mx-auto mb-3 h-7 w-7 text-gold-300 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                      strokeWidth={1.8}
                    />
                    <span className="font-display text-lg text-cream">Xem tất cả</span>
                    <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.2em] text-ash">
                      Liên hệ Zalo
                    </span>
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============ 03 · PATH (editorial rows) ============ */}
      <section
        id="path"
        className="relative scroll-mt-24 border-t border-gold-400/10 bg-ink-900/30"
      >
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-14 flex items-start gap-5">
            <span className="pt-2 font-mono text-sm text-gold-400/70">03</span>
            <div className="max-w-2xl">
              <p className="kicker mb-3">Lộ trình 3 bước</p>
              <h2 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-5xl">
                Từ người mới đến nhà giao dịch{" "}
                <span className="text-gold-gradient">kỷ luật</span>
              </h2>
            </div>
          </Reveal>

          <div>
            {PATH.map((step, i) => (
              <Reveal key={step.no} delay={i * 90}>
                <div className="group grid items-center gap-4 border-t border-gold-400/12 py-9 md:grid-cols-12 md:gap-6">
                  <div className="font-display text-5xl font-extrabold leading-none text-gold-400/15 transition-colors duration-500 group-hover:text-gold-400/35 md:col-span-2 lg:text-6xl">
                    {step.no}
                  </div>
                  <div className="flex items-center gap-4 md:col-span-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/5 text-gold-300 transition-colors duration-500 group-hover:border-gold-400/50">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-cream">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-sand md:col-span-6">{step.desc}</p>
                </div>
              </Reveal>
            ))}
            <div className="border-t border-gold-400/12" />
          </div>
        </div>
      </section>

      {/* ============ 04 · COMMUNITY (asymmetric) ============ */}
      <section id="community" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <Reveal className="flex flex-col justify-center lg:col-span-5">
            <div className="mb-3 flex items-center gap-4">
              <span className="font-mono text-sm text-gold-400/70">04</span>
              <span className="kicker">Cộng đồng</span>
            </div>
            <h2 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-5xl">
              Bạn không
              <br />
              đi một mình
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-sand">
              Tham gia nhóm Zalo để được cấp tài khoản, hỏi đáp trực tiếp, nhận lịch live và đồng hành cùng những người giao dịch nghiêm túc.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                { id: "account", icon: ShieldCheck, label: "Được cấp tài khoản học chính chủ" },
                { id: "support", icon: Users, label: "Hỗ trợ & hỏi đáp trong cộng đồng" },
                { id: "updates", icon: PlayCircle, label: "Cập nhật bài giảng & buổi live mới" },
              ].map((f) => (
                <li key={f.id} className="flex items-center gap-3 text-cream">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-400/25 bg-gold-400/5 text-gold-300">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm">{f.label}</span>
                </li>
              ))}
            </ul>
            <div className="mt-9">
              <button onClick={openZalo} className="btn-gold text-base">
                <MessageCircle className="h-5 w-5" />
                Tham gia cộng đồng
              </button>
            </div>
          </Reveal>

          <Reveal delay={120} className="relative lg:col-span-7">
            <div className="grain relative h-full overflow-hidden rounded-[28px] border border-gold-400/15 bg-gradient-to-br from-ink-800 to-ink-950 p-10 lg:p-14">
              <div className="absolute inset-0 bg-radial-gold" />
              <div
                className="pointer-events-none absolute -bottom-10 -right-6 select-none font-display text-[12rem] font-extrabold leading-none text-gold-400/[0.05]"
                aria-hidden
              >
                ❝
              </div>
              <div className="relative flex h-full flex-col justify-between gap-12">
                <Quote className="h-10 w-10 text-gold-400/40" />
                <p className="font-display text-2xl font-medium leading-snug text-cream sm:text-3xl lg:text-[2.4rem]">
                  “Kỷ luật và hệ thống quan trọng hơn mọi tín hiệu. Đó là điều cộng đồng này theo đuổi.”
                </p>
                <div className="flex items-center gap-3">
                  <LogoMark className="h-11 w-11 rounded-full" />
                  <div>
                    <div className="text-sm font-semibold text-cream">Trader Community</div>
                    <div className="text-xs text-ash">Học viện trading</div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 05 · PROOF (featured + stacked) ============ */}
      <section id="proof" className="scroll-mt-24 border-t border-gold-400/10 bg-ink-900/30">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-14 flex items-start gap-5">
            <span className="pt-2 font-mono text-sm text-gold-400/70">05</span>
            <div>
              <p className="kicker mb-3">Lời chứng thực</p>
              <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
                Học viên nói gì
              </h2>
            </div>
          </Reveal>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Featured */}
            <Reveal className="lg:col-span-7">
              <figure className="flex h-full flex-col justify-between rounded-[28px] border border-gold-400/15 bg-ink-950 p-9 lg:p-12">
                <div>
                  <div className="mb-6 flex gap-1 text-gold-400">
                    {"★★★★★".split("").map((s, j) => (
                      <span key={j}>{s}</span>
                    ))}
                  </div>
                  <blockquote className="font-display text-2xl font-medium leading-snug text-cream sm:text-3xl">
                    “{PROOF[0].quote}”
                  </blockquote>
                </div>
                <figcaption className="mt-10 flex items-center gap-3 border-t border-gold-400/10 pt-6">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-gold-grad font-display font-bold text-cocoa">
                    {PROOF[0].name.charAt(0)}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-cream">{PROOF[0].name}</div>
                    <div className="text-xs text-ash">{PROOF[0].role}</div>
                  </div>
                </figcaption>
              </figure>
            </Reveal>

            {/* Stacked */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {PROOF.slice(1).map((p, i) => (
                <Reveal key={p.name} delay={(i + 1) * 110} className="flex-1">
                  <figure className="flex h-full flex-col justify-between rounded-[24px] border border-gold-400/12 bg-ink-950 p-7 transition-colors duration-500 hover:border-gold-400/30">
                    <blockquote className="text-[15px] leading-relaxed text-cream/90">
                      “{p.quote}”
                    </blockquote>
                    <figcaption className="mt-6 border-t border-gold-400/10 pt-5">
                      <div className="text-sm font-semibold text-cream">{p.name}</div>
                      <div className="text-xs text-ash">{p.role}</div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SiteFooter onRegister={openZalo} />
      <ZaloQRModal isOpen={showZalo} onClose={() => setShowZalo(false)} />
    </div>
  );
}

/* ---------------------------- Sub-components ---------------------------- */

function MonoTab({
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
      className={`relative pb-3 font-mono text-xs uppercase tracking-[0.16em] transition-colors duration-300 ${
        active ? "text-cream" : "text-ash hover:text-sand"
      }`}
    >
      {children}
      <span
        className={`absolute -bottom-px left-0 h-px bg-gold-400 transition-all duration-300 ${
          active ? "w-full" : "w-0"
        }`}
      />
    </button>
  );
}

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

/** Numbered horizontal-rail course card for the editorial landing. */
function CourseRailCard({
  course,
  index,
  onClick,
}: {
  course: Course;
  index: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-[26px] border border-gold-400/12 bg-ink-900/70 text-left transition-all duration-500 hover:-translate-y-1.5 hover:border-gold-400/40 hover:shadow-lift sm:w-[340px]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-800">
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
        <span className="absolute left-4 top-3 font-mono text-xs tabular-nums text-gold-300">
          {String(index + 1).padStart(2, "0")}
        </span>
        {course.category && (
          <span className="absolute bottom-4 left-4 rounded-pill border border-gold-400/30 bg-ink-950/70 px-3 py-1 text-xs font-medium text-gold-300 backdrop-blur">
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
    </button>
  );
}

/** Grid course card retained for the logged-in library view. */
function CourseCard({ course, onClick }: { course: Course; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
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
    </button>
  );
}
