import { useOutletContext } from "react-router-dom";
import {
  Quote,
  Star,
  Play,
  ArrowUpRight,
  ShieldCheck,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import Reveal from "../../components/ui/Reveal";

/* ------------------------------------------------------------------ */
/* Static content — curated, education-focused testimonials.          */
/* ------------------------------------------------------------------ */

interface Stat {
  figure: string;
  label: string;
  sub: string;
}

const STATS: Stat[] = [
  {
    figure: "12.400+",
    label: "Học viên",
    sub: "đã đi qua lộ trình từ con số 0",
  },
  {
    figure: "4.9/5",
    label: "Điểm hài lòng",
    sub: "trên hơn 3.100 lượt đánh giá",
  },
  {
    figure: "92%",
    label: "Hoàn thành",
    sub: "tỷ lệ kết thúc khóa học 100X",
  },
  {
    figure: "180+",
    label: "Buổi live",
    sub: "phân tích thị trường mỗi năm",
  },
];

interface Featured {
  quote: string;
  name: string;
  role: string;
  initials: string;
}

const FEATURED: Featured[] = [
  {
    quote:
      "Trước đây tôi giao dịch theo cảm tính và cháy tài khoản hai lần. Sau lộ trình ở Trader Community, lần đầu tiên tôi có một hệ thống vào lệnh, quản trị vốn và nhật ký giao dịch rõ ràng. Kỷ luật mới là thứ thay đổi mọi thứ.",
    name: "Nguyễn Minh Quân",
    role: "Học viên khóa 100X · Hà Nội",
    initials: "MQ",
  },
  {
    quote:
      "Điều tôi trân trọng nhất không phải tín hiệu mà là tư duy. Đội ngũ huấn luyện dạy tôi cách đọc cấu trúc thị trường và chấp nhận rủi ro có kiểm soát. Cộng đồng Zalo luôn có người phản biện khi tôi sắp ra quyết định cảm tính.",
    name: "Trần Thị Hải Yến",
    role: "Nhà đầu tư bán thời gian · TP.HCM",
    initials: "HY",
  },
];

interface Card {
  quote: string;
  name: string;
  role: string;
  initials: string;
}

const CARDS: Card[] = [
  {
    quote:
      "Lộ trình từ số 0 được sắp xếp cực kỳ logic. Mỗi tuần một viên gạch, không nhồi nhét. Tôi từ người chưa biết nến là gì giờ đã đọc được biểu đồ.",
    name: "Lê Hoàng Phúc",
    role: "Kỹ sư phần mềm",
    initials: "HP",
  },
  {
    quote:
      "Phần quản trị vốn xứng đáng giá trị cả khóa học. Tôi học được cách giới hạn rủi ro mỗi lệnh và ngủ ngon hơn rất nhiều.",
    name: "Phạm Thu Trang",
    role: "Chủ doanh nghiệp nhỏ",
    initials: "TT",
  },
  {
    quote:
      "Buổi live phân tích thị trường mỗi tuần là điểm cộng lớn. Được nghe huấn luyện viên giải thích lý do đằng sau từng quyết định rất giá trị.",
    name: "Đỗ Anh Khoa",
    role: "Sinh viên tài chính",
    initials: "AK",
  },
  {
    quote:
      "Tôi thích sự thẳng thắn ở đây. Không hứa hẹn làm giàu nhanh, chỉ tập trung vào kỹ năng và kỷ luật bền vững.",
    name: "Vũ Ngọc Bích",
    role: "Nhân viên ngân hàng",
    initials: "NB",
  },
  {
    quote:
      "Nhật ký giao dịch là thói quen mà khóa học gây dựng cho tôi. Nhìn lại dữ liệu của chính mình, tôi mới thấy lỗi lặp đi lặp lại ở đâu.",
    name: "Bùi Tấn Dũng",
    role: "Freelancer",
    initials: "TD",
  },
  {
    quote:
      "Cộng đồng phản biện rất văn minh. Khi tôi chia sẻ một kèo, luôn có người chỉ ra điểm yếu trong luận điểm thay vì tâng bốc.",
    name: "Hoàng Thị Mai",
    role: "Giáo viên",
    initials: "HM",
  },
  {
    quote:
      "Tài liệu được cập nhật liên tục, video xem lại không giới hạn. Tôi học theo nhịp của mình mà không sợ bị bỏ lại phía sau.",
    name: "Ngô Quốc Việt",
    role: "Quản lý dự án",
    initials: "QV",
  },
  {
    quote:
      "Điều khiến tôi gắn bó là sự minh bạch về rủi ro. Mọi nội dung đều nhắc rằng đây là giáo dục, quyết định cuối cùng là của mình.",
    name: "Trương Khánh Linh",
    role: "Dược sĩ",
    initials: "KL",
  },
  {
    quote:
      "Sau sáu tháng, tôi không còn FOMO. Tôi có checklist trước mỗi lệnh và biết khi nào nên đứng ngoài. Đó là sự trưởng thành lớn nhất.",
    name: "Đặng Hữu Thành",
    role: "Nhà giao dịch toàn thời gian",
    initials: "HT",
  },
  {
    quote:
      "Đội ngũ hỗ trợ trả lời nhanh và tận tâm. Mọi thắc mắc kỹ thuật lẫn tâm lý giao dịch đều được lắng nghe nghiêm túc.",
    name: "Lý Phương Anh",
    role: "Chuyên viên marketing",
    initials: "PA",
  },
];

interface VideoTile {
  name: string;
  role: string;
  caption: string;
}

const VIDEOS: VideoTile[] = [
  {
    name: "Câu chuyện của Quân",
    role: "Từ cháy tài khoản đến kỷ luật",
    caption: "06:24",
  },
  {
    name: "Hải Yến chia sẻ",
    role: "Tư duy quản trị rủi ro",
    caption: "04:51",
  },
  {
    name: "Hành trình của Phúc",
    role: "Người mới bắt đầu từ số 0",
    caption: "08:10",
  },
];

/* ------------------------------------------------------------------ */
/* Small presentational helpers.                                       */
/* ------------------------------------------------------------------ */

function Stars() {
  return (
    <div className="flex items-center gap-1" aria-label="Đánh giá 5 trên 5 sao">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className="h-4 w-4 fill-gold-400 text-gold-400"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function Avatar({ initials }: { initials: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-grad font-mono text-sm font-bold text-cocoa shadow-gold-sm"
    >
      {initials}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Page.                                                               */
/* ------------------------------------------------------------------ */

export default function TestimonialsPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  return (
    <div>
      {/* ── 1. HERO ──────────────────────────────────────────────── */}
      <section className="grain relative overflow-hidden px-5 pb-20 pt-32 sm:px-8 sm:pt-40">
        <div className="absolute inset-0 bg-radial-gold" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/40 to-transparent" />

        <div className="relative mx-auto max-w-7xl">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="kicker mb-4">Lời chứng thực</p>
            <h1 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-6xl">
              Niềm tin được xây từ{" "}
              <span className="text-gold-gradient">kết quả thật</span>, không phải lời hứa.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-sand sm:text-lg">
              Hàng nghìn học viên đã đi qua lộ trình giao dịch có kỷ luật cùng Trader Community. Đây
              là tiếng nói của họ — chân thực, đa dạng và tập trung vào quá trình trưởng thành.
            </p>
          </Reveal>

          <Reveal delay={120} className="mt-10 flex flex-wrap justify-center gap-3">
            <button onClick={openZalo} className="btn-gold text-base">
              <Sparkles className="h-5 w-5" strokeWidth={2.2} />
              Tham gia cộng đồng
            </button>
            <a href="#stories" className="btn-outline text-base">
              Đọc câu chuyện
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
            </a>
          </Reveal>

          <Reveal delay={200}>
            <p className="mx-auto mt-6 max-w-xl text-center text-xs leading-relaxed text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư. Kết quả cá nhân có thể khác
              nhau và phụ thuộc vào nỗ lực của mỗi người.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── 2. TRUST STAT BAND ───────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-8 sm:px-8">
        <Reveal>
          <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 lg:grid-cols-4">
            {STATS.map((s, i) => (
              <Reveal
                key={s.label}
                delay={(i % 4) * 90}
                className={`border-gold-400/10 p-7 sm:p-8 ${
                  i % 2 === 0 ? "border-r" : ""
                } ${i < 2 ? "border-b lg:border-b-0" : ""} ${
                  i === 1 ? "lg:border-r" : ""
                } ${i === 2 ? "lg:border-r" : ""}`}
              >
                <p className="font-display text-3xl font-bold tracking-tightest text-gold-gradient sm:text-4xl">
                  {s.figure}
                </p>
                <p className="mt-2 font-display text-base font-semibold text-cream">
                  {s.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ash">{s.sub}</p>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── 3. FEATURED TESTIMONIALS ─────────────────────────────── */}
      <section
        id="stories"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8"
      >
        <Reveal className="mb-12">
          <p className="kicker mb-3">Câu chuyện tiêu biểu</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Khi kỷ luật thay đổi{" "}
            <span className="text-gold-gradient">cách họ giao dịch</span>
          </h2>
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-2">
          {FEATURED.map((f, i) => (
            <Reveal key={f.name} delay={(i % 2) * 120}>
              <figure className="group relative h-full overflow-hidden rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift sm:p-10">
                <div
                  className="pointer-events-none absolute inset-0 bg-radial-gold opacity-40"
                  aria-hidden="true"
                />
                <Quote
                  className="relative h-12 w-12 text-gold-400"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <blockquote className="relative mt-6">
                  <p className="font-display text-xl font-medium leading-snug tracking-tight text-cream sm:text-2xl">
                    “{f.quote}”
                  </p>
                </blockquote>
                <figcaption className="relative mt-8 flex items-center gap-4 border-t border-gold-400/10 pt-6">
                  <Avatar initials={f.initials} />
                  <div>
                    <p className="font-display text-base font-semibold text-cream">
                      {f.name}
                    </p>
                    <p className="text-sm text-sand">{f.role}</p>
                  </div>
                  <Stars />
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 4. TESTIMONIAL GRID ──────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Reveal className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="kicker mb-3">Tiếng nói cộng đồng</p>
            <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
              Hàng nghìn hành trình,{" "}
              <span className="text-gold-gradient">một sự thật chung</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-sand">
            Từ sinh viên đến chủ doanh nghiệp — điểm chung của họ là sự kiên trì và một hệ thống
            giao dịch có kỷ luật.
          </p>
        </Reveal>

        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 [column-fill:_balance]">
          {CARDS.map((c, i) => (
            <Reveal
              key={c.name}
              delay={(i % 3) * 90}
              className="mb-6 break-inside-avoid"
            >
              <figure className="group rounded-3xl border border-gold-400/12 bg-ink-900/70 p-7 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <Stars />
                <blockquote className="mt-4">
                  <p className="text-[15px] leading-relaxed text-cream/90">
                    “{c.quote}”
                  </p>
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-gold-400/10 pt-5">
                  <Avatar initials={c.initials} />
                  <div>
                    <p className="font-display text-sm font-semibold text-cream">
                      {c.name}
                    </p>
                    <p className="text-xs text-ash">{c.role}</p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 5. VIDEO TESTIMONIAL STRIP ───────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Reveal className="mb-12">
          <p className="kicker mb-3">Lắng nghe trực tiếp</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Chân dung học viên qua{" "}
            <span className="text-gold-gradient">video</span>
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-sand">
            Những chia sẻ chân thực, không kịch bản, về hành trình rèn luyện tư duy và kỷ luật giao
            dịch.
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-3">
          {VIDEOS.map((v, i) => (
            <Reveal key={v.name} delay={(i % 3) * 90}>
              <button
                type="button"
                aria-label={`Phát video: ${v.name}`}
                className="group relative block aspect-video w-full overflow-hidden rounded-3xl border border-gold-400/12 bg-gradient-to-br from-ink-800 to-ink-950 text-left transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
              >
                <span
                  className="pointer-events-none absolute inset-0 bg-radial-gold opacity-60"
                  aria-hidden="true"
                />
                <span
                  className="grain pointer-events-none absolute inset-0"
                  aria-hidden="true"
                />

                {/* Play ring */}
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full border border-gold-400/50 bg-ink-950/40 backdrop-blur-sm transition-all duration-500 group-hover:scale-110 group-hover:border-gold-400 group-hover:shadow-gold">
                    <Play
                      className="ml-0.5 h-6 w-6 fill-gold-400 text-gold-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                </span>

                {/* Caption overlay */}
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink-950 via-ink-950/70 to-transparent p-5">
                  <span className="block">
                    <span className="block font-display text-base font-semibold text-cream">
                      {v.name}
                    </span>
                    <span className="block text-xs text-sand">{v.role}</span>
                  </span>
                  <span className="rounded-pill border border-gold-400/30 bg-ink-950/60 px-2.5 py-1 font-mono text-[11px] text-gold-300">
                    {v.caption}
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120}>
          <p className="mt-6 flex items-center gap-2 text-xs text-ash">
            <ShieldCheck className="h-4 w-4 text-gold-400" aria-hidden="true" />
            Các chia sẻ phản ánh trải nghiệm cá nhân. Nội dung mang tính giáo dục, không phải lời
            khuyên đầu tư.
          </p>
        </Reveal>
      </section>

      {/* ── 6. CTA BAND ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-28 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900 p-8 sm:p-14">
            <div className="absolute inset-0 bg-radial-gold" aria-hidden="true" />
            <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />

            <div className="relative flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="kicker mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  Hành trình của bạn bắt đầu hôm nay
                </p>
                <h2 className="font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                  Trở thành câu chuyện{" "}
                  <span className="text-gold-gradient">tiếp theo</span>{" "}
                  của cộng đồng.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-sand">
                  Tham gia cùng hàng nghìn học viên đang xây dựng tư duy giao dịch kỷ luật. Được
                  đồng hành, phản biện và học theo nhịp của riêng bạn.
                </p>
                <p className="mt-4 max-w-xl text-xs leading-relaxed text-ash">
                  Nội dung mang tính giáo dục, không phải lời khuyên đầu tư. Giao dịch tài chính
                  tiềm ẩn rủi ro mất vốn.
                </p>
              </div>

              <button onClick={openZalo} className="btn-gold shrink-0 text-base">
                <Sparkles className="h-5 w-5" strokeWidth={2.2} />
                Nhận tài khoản qua Zalo
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
