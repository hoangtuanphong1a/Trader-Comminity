import { Link, useOutletContext } from "react-router-dom";
import {
  MessageCircle,
  ArrowUpRight,
  ArrowRight,
  Users,
  ShieldCheck,
  HeartHandshake,
  CalendarClock,
  Video,
  Lightbulb,
  Quote,
  Heart,
  Sparkles,
  TrendingUp,
  BookOpen,
  Headphones,
  type LucideIcon,
} from "lucide-react";
import Reveal from "../../components/ui/Reveal";

/* ----------------------------- Static content ----------------------------- */

interface Benefit {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const BENEFITS: Benefit[] = [
  {
    icon: ShieldCheck,
    title: "Tài khoản học chính chủ",
    desc: "Được cấp quyền truy cập trọn đời vào thư viện bài giảng, cập nhật liên tục khi có nội dung mới.",
  },
  {
    icon: HeartHandshake,
    title: "Hỏi đáp & mentor đồng hành",
    desc: "Mọi thắc mắc về setup, vào lệnh hay quản trị vốn đều được giải đáp ngay trong nhóm.",
  },
  {
    icon: CalendarClock,
    title: "Lịch live cố định",
    desc: "Tham gia các buổi phân tích thị trường, review giao dịch theo lịch hằng tuần.",
  },
  {
    icon: Users,
    title: "Mạng lưới đồng đẳng",
    desc: "Kết nối với những nhà giao dịch nghiêm túc, cùng nhau giữ kỷ luật và trách nhiệm.",
  },
  {
    icon: TrendingUp,
    title: "Nhật ký & backtest chung",
    desc: "Chia sẻ nhật ký giao dịch, học từ thắng lẫn thua để hoàn thiện hệ thống của bạn.",
  },
  {
    icon: Lightbulb,
    title: "Tài nguyên độc quyền",
    desc: "Checklist, mẫu nhật ký, watchlist và bộ công cụ chỉ dành riêng cho thành viên.",
  },
];

interface Channel {
  icon: LucideIcon;
  tag: string;
  title: string;
  desc: string;
  points: string[];
}

const CHANNELS: Channel[] = [
  {
    icon: MessageCircle,
    tag: "Trao đổi mỗi ngày",
    title: "Nhóm Zalo",
    desc: "Không gian trò chuyện chính của cộng đồng — nơi bạn được cấp tài khoản, hỏi đáp và cập nhật thông báo nhanh nhất.",
    points: [
      "Hỗ trợ phản hồi trong ngày",
      "Thông báo lịch live & bài mới",
      "Hỏi đáp setup thực chiến",
    ],
  },
  {
    icon: Video,
    tag: "Hằng tuần",
    title: "Buổi live phân tích",
    desc: "Cùng mentor mổ xẻ biểu đồ, đọc bối cảnh thị trường và review những lệnh đã vào để rút kinh nghiệm.",
    points: [
      "Phân tích đa khung thời gian",
      "Review lệnh của học viên",
      "Q&A trực tiếp cuối buổi",
    ],
  },
  {
    icon: BookOpen,
    tag: "Truy cập mọi lúc",
    title: "Thư viện video",
    desc: "Toàn bộ bài giảng được sắp xếp theo lộ trình, xem lại không giới hạn để củng cố từng kỹ năng.",
    points: [
      "Học theo cấp độ rõ ràng",
      "Xem lại không giới hạn",
      "Cập nhật nội dung mới",
    ],
  },
];

interface Post {
  initials: string;
  name: string;
  time: string;
  body: string;
  likes: number;
  tag: string;
}

const FEED: Post[] = [
  {
    initials: "MQ",
    name: "Minh Quân",
    time: "2 GIỜ TRƯỚC",
    body: "Tuần này mình giữ đúng kế hoạch, chỉ vào 3 lệnh đạt R:R tối thiểu 1:2. Kỷ luật đang dần thành thói quen, cảm ơn cả nhà đã nhắc nhau!",
    likes: 48,
    tag: "Nhật ký",
  },
  {
    initials: "TH",
    name: "Thu Hà",
    time: "5 GIỜ TRƯỚC",
    body: "Vừa xem lại buổi live phân tích vùng cung cầu, áp dụng vào watchlist thấy rõ ràng hơn hẳn. Bài giảng số 12 đáng xem lại nhiều lần.",
    likes: 36,
    tag: "Học tập",
  },
  {
    initials: "ĐA",
    name: "Đức Anh",
    time: "HÔM QUA",
    body: "Hỏi nhanh: mọi người quản trị vốn cho tài khoản nhỏ thế nào? Mình đang để rủi ro 1%/lệnh, thấy tâm lý nhẹ hơn nhiều so với trước.",
    likes: 29,
    tag: "Hỏi đáp",
  },
  {
    initials: "LP",
    name: "Lan Phương",
    time: "HÔM QUA",
    body: "Sau 2 tháng theo lộ trình, lần đầu tiên mình có một tháng giao dịch không cháy tài khoản. Tiến bộ nhỏ nhưng ý nghĩa lớn.",
    likes: 57,
    tag: "Chia sẻ",
  },
];

const STATS = [
  { value: "1.2K+", label: "Thành viên" },
  { value: "120+", label: "Bài giảng" },
  { value: "48", label: "Buổi live đã diễn ra" },
  { value: "4.9★", label: "Đánh giá cộng đồng" },
];

const TESTIMONIALS = [
  {
    quote:
      "Điều giữ mình ở lại không phải tín hiệu, mà là cảm giác có người đồng hành mỗi khi nản. Cộng đồng giúp mình giữ kỷ luật.",
    name: "Thu Hà",
    role: "Nhà giao dịch bán thời gian",
  },
  {
    quote:
      "Hỏi là có người trả lời, sai là có người chỉ. Mình tiến bộ nhanh hơn hẳn so với khi tự học một mình.",
    name: "Đức Anh",
    role: "Học viên khoá 100X",
  },
];

/* -------------------------------- Component -------------------------------- */

export default function CommunityPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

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
          <Reveal>
            <span className="kicker inline-flex items-center gap-2 rounded-pill border border-gold-400/25 bg-gold-400/5 px-4 py-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Cộng đồng Trader Community
            </span>
          </Reveal>

          <Reveal delay={100}>
            <h1 className="mt-7 font-display text-[2.7rem] font-extrabold leading-[1.05] tracking-tightest text-cream sm:text-6xl lg:text-7xl">
              Giao dịch một mình rất khó.
              <br />
              <span className="text-gold-gradient">Cùng nhau</span>{" "}
              thì khác.
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-sand sm:text-lg">
              Một nơi để bạn học có lộ trình, hỏi khi bí, được nhắc nhở khi mất kỷ luật và được cổ vũ khi tiến bộ. Cộng đồng của những người giao dịch nghiêm túc.
            </p>
          </Reveal>

          <Reveal delay={300}>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button onClick={openZalo} className="btn-gold w-full text-base sm:w-auto">
                <MessageCircle className="h-5 w-5" />
                Tham gia cộng đồng
              </button>
              <a href="#channels" className="btn-outline w-full text-base sm:w-auto">
                Khám phá các kênh
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </Reveal>

          <Reveal delay={380}>
            <p className="mt-6 text-xs text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============================ BENEFITS ============================ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Vì sao tham gia</p>
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
            Lợi ích khi là{" "}
            <span className="text-gold-gradient">thành viên</span>
          </h2>
          <p className="mt-5 text-base leading-relaxed text-sand">
            Không chỉ là một nhóm chat. Đây là môi trường giúp bạn duy trì kỷ luật, học đúng hướng và tiến bộ bền vững cùng cộng đồng.
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={(i % 3) * 90}>
              <article className="group h-full rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/5 text-gold-300 transition-colors duration-500 group-hover:border-gold-400/40">
                  <b.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-6 font-display text-xl font-semibold text-cream">
                  {b.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-sand">{b.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================ CHANNELS ============================ */}
      <section
        id="channels"
        className="relative scroll-mt-24 border-y border-gold-400/10 bg-ink-900/40"
      >
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-12 max-w-2xl">
            <p className="kicker mb-3">Các kênh hoạt động</p>
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Ba cách để bạn{" "}
              <span className="text-gold-gradient">đồng hành</span>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-sand">
              Học, hỏi và thực hành — mỗi kênh phục vụ một nhịp khác nhau trong hành trình giao dịch của bạn.
            </p>
          </Reveal>

          <div className="grid gap-6 lg:grid-cols-3">
            {CHANNELS.map((c, i) => (
              <Reveal key={c.title} delay={i * 110}>
                <article className="group flex h-full flex-col rounded-3xl border border-gold-400/12 bg-ink-950 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/5 text-gold-300">
                      <c.icon className="h-6 w-6" />
                    </span>
                    <span className="kicker text-[0.65rem]">{c.tag}</span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl font-semibold text-cream">
                    {c.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-sand">{c.desc}</p>
                  <ul className="mt-6 space-y-3 border-t border-gold-400/10 pt-6">
                    {c.points.map((p) => (
                      <li key={p} className="flex items-start gap-3 text-sm text-cream/90">
                        <ArrowUpRight
                          className="mt-0.5 h-4 w-4 shrink-0 text-gold-400"
                          strokeWidth={2.4}
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========================= COMMUNITY FEED ========================= */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="kicker mb-3">Nhịp sống cộng đồng</p>
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Hoạt động cộng đồng
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ash">
            Một lát cắt từ những gì đang diễn ra mỗi ngày — nhật ký, câu hỏi và những bước tiến nhỏ.
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          {FEED.map((post, i) => (
            <Reveal key={post.name} delay={(i % 2) * 90}>
              <article className="group h-full rounded-3xl border border-gold-400/12 bg-ink-900/70 p-7 transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift">
                <header className="flex items-center gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-grad font-display font-bold text-cocoa"
                    aria-hidden
                  >
                    {post.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-cream">
                        {post.name}
                      </span>
                      <span className="rounded-pill border border-gold-400/20 bg-gold-400/5 px-2 py-0.5 text-[0.65rem] font-medium text-gold-300">
                        {post.tag}
                      </span>
                    </div>
                    <time className="font-mono text-xs uppercase tracking-widest text-ash">
                      {post.time}
                    </time>
                  </div>
                </header>

                <p className="mt-4 text-sm leading-relaxed text-cream/90">{post.body}</p>

                <footer className="mt-5 flex items-center gap-2 border-t border-gold-400/10 pt-4 text-sm text-sand">
                  <Heart
                    className="h-4 w-4 text-gold-400 transition-transform duration-300 group-hover:scale-110"
                    aria-hidden
                  />
                  <span className="font-mono">{post.likes}</span>
                  <span className="text-ash">lượt thích</span>
                </footer>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120} className="mt-8">
          <p className="text-center text-xs text-ash">
            Nội dung minh hoạ. Tham gia nhóm để theo dõi hoạt động thực tế mỗi ngày.
          </p>
        </Reveal>
      </section>

      {/* =========================== STAT BAND =========================== */}
      <section className="relative border-y border-gold-400/10 bg-ink-900/40">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <Reveal className="mb-10 text-center">
            <p className="kicker mb-3">Cộng đồng đang lớn mạnh</p>
            <h2 className="font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
              Bạn không bắt đầu một mình
            </h2>
          </Reveal>

          <Reveal delay={120}>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/[0.06] lg:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label} className="bg-ink-950/70 px-4 py-8 text-center">
                  <div className="font-mono text-3xl font-semibold text-gold-300 sm:text-4xl">
                    {s.value}
                  </div>
                  <div className="mt-2 text-xs uppercase tracking-widest text-ash">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========================= TESTIMONIALS ========================= */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="kicker mb-3">Tiếng nói thành viên</p>
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tightest text-cream sm:text-5xl">
              Họ ở lại vì điều gì
            </h2>
          </div>
          <Link
            to="/loi-chung-thuc"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-gold-300 transition-colors hover:text-gold-200"
          >
            Xem tất cả lời chứng thực
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={2.4}
            />
          </Link>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          {TESTIMONIALS.map((item, i) => (
            <Reveal key={item.name} delay={i * 110}>
              <figure className="flex h-full flex-col rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <Quote className="h-9 w-9 text-gold-400/40" aria-hidden />
                <blockquote className="mt-5 flex-1 font-display text-xl font-medium leading-snug text-cream sm:text-2xl">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-gold-400/10 pt-6">
                  <span
                    className="grid h-10 w-10 place-items-center rounded-full bg-gold-grad font-display font-bold text-cocoa"
                    aria-hidden
                  >
                    {item.name.charAt(0)}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-cream">{item.name}</div>
                    <div className="text-xs text-ash">{item.role}</div>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================== CTA ============================== */}
      <section className="mx-auto max-w-7xl px-5 pb-28 sm:px-8">
        <Reveal>
          <div className="grain relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-gradient-to-br from-ink-800 to-ink-950 p-8 sm:p-14">
            <div className="absolute inset-0 bg-radial-gold" aria-hidden />
            <div className="relative flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/20 bg-gold-400/5 text-gold-300">
                  <Headphones className="h-6 w-6" />
                </span>
                <h2 className="mt-6 font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                  Sẵn sàng đồng hành cùng{" "}
                  <span className="text-gold-gradient">cộng đồng</span>
                  ?
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-sand">
                  Nhắn Zalo để được cấp tài khoản, tham gia nhóm và bắt đầu hành trình giao dịch có kỷ luật ngay hôm nay.
                </p>
                <p className="mt-5 text-xs text-ash">
                  Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
                </p>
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
