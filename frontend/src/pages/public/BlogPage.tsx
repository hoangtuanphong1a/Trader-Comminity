import { useMemo, useState, type ComponentType } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  Clock,
  TrendingUp,
  Wallet,
  Brain,
  LineChart,
  BookOpen,
  Mail,
  Sparkles,
  Tag,
} from "lucide-react";
import Reveal from "../../components/ui/Reveal";

/* ------------------------------------------------------------------ */
/*  Static sample data — chủ đề trading                               */
/* ------------------------------------------------------------------ */

interface Article {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  readTime: string;
  tone: string; // gradient utility for the placeholder cover
}

// Topic filter options (also displayed directly as button labels)
const TOPICS = [
  "Tất cả",
  "Price Action",
  "Quản trị vốn",
  "Tâm lý",
  "Backtest",
  "Phân tích kỹ thuật",
] as const;

const FEATURED: Article = {
  id: "featured",
  category: "Price Action",
  title: "Đọc hành vi giá như đọc một câu chuyện: cấu trúc thị trường từ A đến Z",
  excerpt:
    "Trước khi vẽ thêm bất kỳ indicator nào, hãy học cách lắng nghe chính cây nến. Bài viết bóc tách cấu trúc thị trường — đỉnh, đáy, vùng thanh khoản và dấu chân của dòng tiền lớn — để bạn vào lệnh vì lý do, không phải vì cảm xúc.",
  author: "Minh Trần",
  date: "28 Th5, 2026",
  readTime: "12 phút đọc",
  tone: "from-gold-700/40 via-ink-800 to-ink-950",
};

const ARTICLES: Article[] = [
  {
    id: "a1",
    category: "Quản trị vốn",
    title: "Quy tắc 1%: vì sao trader sống sót không phải người thắng nhanh nhất",
    excerpt:
      "Tài khoản của bạn là một doanh nghiệp. Cách bạn phân bổ rủi ro trên mỗi lệnh quyết định việc bạn còn ở lại cuộc chơi sau 100 lệnh tiếp theo hay không.",
    author: "Hà Nguyễn",
    date: "26 Th5, 2026",
    readTime: "8 phút đọc",
    tone: "from-gold-600/30 via-ink-800 to-ink-950",
  },
  {
    id: "a2",
    category: "Tâm lý",
    title: "FOMO, revenge trade và nghệ thuật không làm gì cả",
    excerpt:
      "Phần lớn thua lỗ không đến từ một chiến lược tồi, mà từ việc bỏ qua chính chiến lược đó. Cách xây dựng kỷ luật cảm xúc qua nhật ký giao dịch.",
    author: "Đức Phạm",
    date: "23 Th5, 2026",
    readTime: "7 phút đọc",
    tone: "from-gold-500/25 via-ink-800 to-ink-950",
  },
  {
    id: "a3",
    category: "Backtest",
    title: "Backtest trung thực: 5 cái bẫy khiến hệ thống của bạn trông đẹp giả tạo",
    excerpt:
      "Curve fitting, survivorship bias, look-ahead bias… Một quy trình kiểm thử thực tế để biết hệ thống của bạn có thật sự có lợi thế hay chỉ may mắn.",
    author: "Lan Vũ",
    date: "21 Th5, 2026",
    readTime: "11 phút đọc",
    tone: "from-gold-700/30 via-ink-800 to-ink-950",
  },
  {
    id: "a4",
    category: "Phân tích kỹ thuật",
    title: "Vùng cung cầu: lập bản đồ những nơi dòng tiền lớn để lại dấu vết",
    excerpt:
      "Cách xác định vùng supply/demand chất lượng cao, lọc nhiễu và kết hợp với khung thời gian lớn để tăng tỷ lệ thắng mà không cần thêm chỉ báo.",
    author: "Minh Trần",
    date: "18 Th5, 2026",
    readTime: "9 phút đọc",
    tone: "from-gold-600/30 via-ink-800 to-ink-950",
  },
  {
    id: "a5",
    category: "Quản trị vốn",
    title: "Position sizing động: điều chỉnh khối lượng theo độ biến động (ATR)",
    excerpt:
      "Khối lượng cố định là tư duy tĩnh trong một thị trường động. Dùng ATR để chuẩn hóa rủi ro giữa các cặp tiền và các giai đoạn biến động khác nhau.",
    author: "Hà Nguyễn",
    date: "15 Th5, 2026",
    readTime: "10 phút đọc",
    tone: "from-gold-500/25 via-ink-800 to-ink-950",
  },
  {
    id: "a6",
    category: "Price Action",
    title: "Mô hình nến đảo chiều: tín hiệu thật và những bản sao đánh lừa",
    excerpt:
      "Pin bar, engulfing, inside bar — không phải lúc nào cũng đáng tin. Bối cảnh là vua: học cách đọc nến trong tương quan với cấu trúc và thanh khoản.",
    author: "Đức Phạm",
    date: "12 Th5, 2026",
    readTime: "8 phút đọc",
    tone: "from-gold-700/30 via-ink-800 to-ink-950",
  },
];

const CATEGORY_ICON: Record<string, ComponentType<{ className?: string }>> = {
  "Price Action": LineChart,
  "Quản trị vốn": Wallet,
  "Tâm lý": Brain,
  Backtest: TrendingUp,
  "Phân tích kỹ thuật": BookOpen,
};

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function BlogPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("Tất cả");
  const [email, setEmail] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARTICLES.filter((a) => {
      const matchTopic = topic === "Tất cả" || a.category === topic;
      const matchQuery =
        q === "" ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchTopic && matchQuery;
    });
  }, [query, topic]);

  const FeaturedIcon = CATEGORY_ICON[FEATURED.category] ?? BookOpen;

  return (
    <div>
      {/* ============================== HERO ============================== */}
      <section className="relative overflow-hidden px-5 pt-32 pb-16 sm:px-8 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-radial-gold opacity-70" />
        <div className="grain pointer-events-none absolute inset-0 opacity-[0.4]" />

        <div className="relative mx-auto max-w-7xl">
          <Reveal className="max-w-3xl">
            <p className="kicker mb-4">Blog</p>
            <h1 className="font-display text-5xl font-semibold tracking-tightest text-cream sm:text-6xl">
              Kiến thức trading,{" "}
              <span className="text-gold-gradient">không màu mè</span>{" "}
              — đủ sâu để hành động.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-sand">
              Những bài viết được biên tập kỹ về price action, quản trị vốn, tâm lý và backtest.
              Viết bởi trader đang giao dịch thật, cho người muốn xây dựng một hệ thống có kỷ luật.
            </p>
          </Reveal>

          {/* Search (UI only) */}
          <Reveal delay={120} className="mt-9 max-w-xl">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="group flex items-center gap-3 rounded-pill border border-gold-400/20 bg-ink-900/70 px-5 py-3 backdrop-blur-sm transition-colors focus-within:border-gold-400/50"
            >
              <Search
                className="h-5 w-5 shrink-0 text-ash transition-colors group-focus-within:text-gold-300"
                aria-hidden="true"
              />
              <label htmlFor="blog-search" className="sr-only">
                Tìm bài viết
              </label>
              <input
                id="blog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo chủ đề, ví dụ: ATR, FOMO, backtest…"
                className="w-full bg-transparent font-mono text-sm text-cream placeholder:text-ash focus:outline-none"
              />
            </form>
          </Reveal>

          {/* Quick stat strip */}
          <Reveal delay={200} className="mt-10">
            <dl className="grid max-w-2xl grid-cols-3 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/10">
              {[
                { k: "120+", v: "Bài viết chuyên sâu" },
                { k: "5", v: "Chủ đề cốt lõi" },
                { k: "Hằng tuần", v: "Cập nhật mới" },
              ].map((s) => (
                <div key={s.v} className="bg-ink-900/80 px-5 py-5 text-center">
                  <dt className="font-mono text-2xl font-semibold text-gold-300">
                    {s.k}
                  </dt>
                  <dd className="mt-1 text-xs text-ash">{s.v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* ============================ FEATURED ============================ */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <Reveal className="mb-10">
          <p className="kicker mb-3">Bài nổi bật</p>
          <h2 className="font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
            Đáng đọc tuần này
          </h2>
        </Reveal>

        <Reveal delay={90}>
          <article className="group grid overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift lg:grid-cols-2">
            {/* Cover placeholder */}
            <div
              className={`relative min-h-[280px] overflow-hidden bg-gradient-to-br ${FEATURED.tone} lg:min-h-full`}
              role="img"
              aria-label={`Ảnh bìa minh họa: ${FEATURED.title}`}
            >
              <div className="absolute inset-0 bg-radial-gold opacity-50" />
              <div className="grain absolute inset-0 opacity-30" />
              <div className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-pill border border-gold-400/30 bg-ink-950/60 px-3 py-1.5 backdrop-blur-sm">
                <FeaturedIcon className="h-3.5 w-3.5 text-gold-300" />
                <span className="font-mono text-[11px] uppercase tracking-wide text-gold-300">
                  {FEATURED.category}
                </span>
              </div>
              <FeaturedIcon
                className="absolute -bottom-6 -right-6 h-44 w-44 text-gold-400/10"
                aria-hidden="true"
              />
            </div>

            {/* Body */}
            <div className="flex flex-col justify-center p-8 sm:p-10">
              <span className="inline-flex w-fit items-center gap-2 rounded-pill bg-gold-400/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wide text-gold-300">
                <Sparkles className="h-3.5 w-3.5" /> Editor's pick
              </span>
              <h3 className="mt-5 font-display text-2xl font-semibold leading-snug tracking-tightest text-cream sm:text-3xl">
                {FEATURED.title}
              </h3>
              <p className="mt-4 leading-relaxed text-sand">{FEATURED.excerpt}</p>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-ash">
                <span className="text-sand">{FEATURED.author}</span>
                <span aria-hidden="true">·</span>
                <span>{FEATURED.date}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> {FEATURED.readTime}
                </span>
              </div>

              <a
                href="#"
                className="mt-7 inline-flex w-fit items-center gap-2 font-semibold text-gold-300 transition-colors hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
              >
                Đọc bài
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </article>
        </Reveal>
      </section>

      {/* ========================= TOPIC FILTER ========================= */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="flex items-center gap-2 border-b border-gold-400/10 pb-5">
            <Tag className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span className="kicker">Lọc theo chủ đề</span>
          </div>
        </Reveal>
        <Reveal delay={90} className="mt-6">
          <div
            className="flex flex-wrap gap-3"
            role="group"
            aria-label="Lọc bài viết theo chủ đề"
          >
            {TOPICS.map((topicId) => {
              const active = topicId === topic;
              return (
                <button
                  key={topicId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTopic(topicId)}
                  className={`rounded-pill border px-4 py-2 text-sm font-medium transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ${
                    active
                      ? "border-transparent bg-gold-grad text-cocoa shadow-gold-sm"
                      : "border-gold-400/20 text-sand hover:border-gold-400/40 hover:text-cream"
                  }`}
                >
                  {topicId}
                </button>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* =========================== ARTICLE GRID =========================== */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        {filtered.length === 0 ? (
          <Reveal>
            <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 px-8 py-20 text-center">
              <Search className="mx-auto h-8 w-8 text-ash" aria-hidden="true" />
              <p className="mt-4 font-display text-xl font-semibold text-cream">
                Không tìm thấy bài viết phù hợp
              </p>
              <p className="mt-2 text-sm text-sand">
                Thử từ khóa khác hoặc chọn lại chủ đề “Tất cả”.
              </p>
            </div>
          </Reveal>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a, i) => {
              const Icon = CATEGORY_ICON[a.category] ?? BookOpen;
              return (
                <Reveal key={a.id} delay={(i % 3) * 90}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                    {/* Cover placeholder */}
                    <div
                      className={`relative h-44 overflow-hidden bg-gradient-to-br ${a.tone}`}
                      role="img"
                      aria-label={`Ảnh bìa minh họa: ${a.title}`}
                    >
                      <div className="grain absolute inset-0 opacity-25" />
                      <Icon
                        className="absolute -bottom-4 -right-4 h-28 w-28 text-gold-400/10 transition-transform duration-500 group-hover:scale-110"
                        aria-hidden="true"
                      />
                      <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-pill border border-gold-400/25 bg-ink-950/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wide text-gold-300 backdrop-blur-sm">
                        <Icon className="h-3 w-3" />
                        {a.category}
                      </span>
                    </div>

                    {/* Body */}
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="font-display text-lg font-semibold leading-snug tracking-tightest text-cream transition-colors group-hover:text-gold-200">
                        {a.title}
                      </h3>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-sand">
                        {a.excerpt}
                      </p>

                      <div className="mt-5 flex items-center justify-between border-t border-gold-400/10 pt-4 font-mono text-[11px] text-ash">
                        <span className="text-sand">{a.author}</span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3 w-3" /> {a.readTime}
                        </span>
                      </div>
                      <span className="mt-1 font-mono text-[11px] text-ash">
                        {a.date}
                      </span>

                      <a
                        href="#"
                        className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-gold-300 transition-colors hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
                      >
                        Đọc bài
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </a>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================= NEWSLETTER CTA ========================= */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900 p-8 sm:p-14">
            <div className="absolute inset-0 bg-radial-gold opacity-80" />
            <div className="grain absolute inset-0 opacity-30" />

            <div className="relative grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="kicker mb-3">Bản tin hàng tuần</p>
                <h2 className="font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                  Một email mỗi tuần.{" "}
                  <span className="text-gold-gradient">Không spam, không hype.</span>
                </h2>
                <p className="mt-4 max-w-md leading-relaxed text-sand">
                  Tổng hợp setup đáng chú ý, một bài học quản trị rủi ro và các bài viết mới — gửi
                  thẳng vào hộp thư của bạn.
                </p>

                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="mt-7 flex flex-col gap-3 sm:flex-row"
                >
                  <div className="flex flex-1 items-center gap-3 rounded-pill border border-gold-400/20 bg-ink-950/60 px-5 py-3 backdrop-blur-sm transition-colors focus-within:border-gold-400/50">
                    <Mail
                      className="h-5 w-5 shrink-0 text-ash"
                      aria-hidden="true"
                    />
                    <label htmlFor="newsletter-email" className="sr-only">
                      Địa chỉ email
                    </label>
                    <input
                      id="newsletter-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ban@email.com"
                      className="w-full bg-transparent font-mono text-sm text-cream placeholder:text-ash focus:outline-none"
                    />
                  </div>
                  <button type="submit" className="btn-gold shrink-0 px-7 py-3">
                    Đăng ký
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                  </button>
                </form>

                <p className="mt-4 max-w-md text-xs leading-relaxed text-ash">
                  Nội dung mang tính giáo dục, không phải lời khuyên đầu tư. Giao dịch tài chính
                  luôn tiềm ẩn rủi ro mất vốn.
                </p>
              </div>

              {/* Side card */}
              <div className="relative rounded-3xl border border-gold-400/15 bg-ink-950/60 p-8 backdrop-blur-sm">
                <ul className="space-y-5">
                  {[
                    {
                      icon: LineChart,
                      title: "Phân tích setup tuần",
                      desc: "Biểu đồ thực tế kèm lý do vào/thoát lệnh.",
                    },
                    {
                      icon: Wallet,
                      title: "Một bài học quản trị vốn",
                      desc: "Ngắn gọn, áp dụng được ngay cho tài khoản của bạn.",
                    },
                    {
                      icon: Brain,
                      title: "Ghi chú tâm lý giao dịch",
                      desc: "Giữ kỷ luật khi thị trường thử thách bạn.",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.title} className="flex gap-4">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold-400/20 bg-gold-400/10">
                          <Icon className="h-5 w-5 text-gold-300" />
                        </span>
                        <div>
                          <p className="font-semibold text-cream">{item.title}</p>
                          <p className="mt-0.5 text-sm text-sand">{item.desc}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  onClick={openZalo}
                  className="btn-outline mt-8 w-full justify-center py-3 text-sm"
                >
                  Tham gia cộng đồng qua Zalo
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
