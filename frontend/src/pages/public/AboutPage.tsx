import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowUpRight,
  MessageCircle,
  ShieldCheck,
  Eye,
  HeartHandshake,
  Swords,
  Linkedin,
  Send,
  Facebook,
  Sparkles,
  Quote,
} from "lucide-react";
import Reveal from "../../components/ui/Reveal";

/* ------------------------------------------------------------------ */
/* Static content                                                      */
/* ------------------------------------------------------------------ */

const STORY_STATS = [
  { value: "2019", label: "Năm khởi nguồn" },
  { value: "6.000+", label: "Học viên đồng hành" },
  { value: "98%", label: "Tỷ lệ hoàn thành lộ trình" },
];

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Kỷ luật",
    desc: "Lợi nhuận bền vững không đến từ may mắn, mà từ một hệ thống được tuân thủ mỗi ngày. Chúng tôi dạy bạn quản trị rủi ro trước khi nói về lợi nhuận.",
  },
  {
    icon: Eye,
    title: "Minh bạch",
    desc: "Mọi kết quả, mọi sai lầm đều được công khai. Không cam kết làm giàu nhanh, không tín hiệu thần thánh — chỉ có dữ liệu và sự thật.",
  },
  {
    icon: HeartHandshake,
    title: "Đồng hành",
    desc: "Bạn không học một mình. Mentor và cộng đồng cùng review giao dịch, cùng vượt qua giai đoạn khó nhất của hành trình.",
  },
  {
    icon: Swords,
    title: "Thực chiến",
    desc: "Kiến thức chỉ có giá trị khi áp dụng được. Mỗi bài học gắn với một tình huống thị trường thật, một quyết định thật, một bài học thật.",
  },
];

const MENTORS = [
  {
    initials: "ML",
    name: "Minh Lâm",
    role: "Founder & Head Coach",
    bio: "12 năm giao dịch phái sinh & ngoại hối. Người xây dựng triết lý 'rủi ro trước, lợi nhuận sau' cho toàn bộ học viện.",
  },
  {
    initials: "TH",
    name: "Thu Hà",
    role: "Price Action Mentor",
    bio: "Chuyên gia phân tích hành vi giá, đào tạo hơn 2.000 học viên đọc biểu đồ mà không phụ thuộc chỉ báo.",
  },
  {
    initials: "QD",
    name: "Quốc Dũng",
    role: "Risk & Psychology Coach",
    bio: "Cố vấn tâm lý giao dịch, giúp học viên giữ vững kỷ luật khi thị trường biến động và cảm xúc lên cao.",
  },
  {
    initials: "AN",
    name: "An Nhiên",
    role: "Community Lead",
    bio: "Người giữ nhịp cộng đồng, tổ chức các buổi live review và bảo đảm mỗi học viên không bị bỏ lại phía sau.",
  },
];

const TIMELINE = [
  {
    year: "2019",
    title: "Những giao dịch đầu tiên được chia sẻ",
    desc: "Bắt đầu từ một nhóm nhỏ vài chục người, chia sẻ nhật ký giao dịch và cùng nhau mổ xẻ từng quyết định thắng — thua.",
  },
  {
    year: "2021",
    title: "Định hình lộ trình từ số 0",
    desc: "Hệ thống hóa kiến thức rời rạc thành một lộ trình bài bản, đặt quản trị vốn làm nền móng thay vì chạy theo tín hiệu.",
  },
  {
    year: "2023",
    title: "Cộng đồng vượt 5.000 thành viên",
    desc: "Mở rộng đội ngũ mentor, ra mắt các buổi live review hằng tuần và chương trình kèm cặp 1:1 cho học viên nghiêm túc.",
  },
  {
    year: "2025",
    title: "Trader Community chính thức thành học viện",
    desc: "Chuẩn hóa chương trình, cấp chứng chỉ hoàn thành và xây nền tảng học tập riêng — nơi kỷ luật trở thành thói quen.",
  },
];

const BAND_STATS = [
  { value: "6.000+", label: "Học viên" },
  { value: "24", label: "Khóa học & chuyên đề" },
  { value: "1.200+", label: "Giờ học & live" },
  { value: "6", label: "Năm kinh nghiệm" },
];

const SOCIALS = [
  { icon: Facebook, label: "Facebook" },
  { icon: Linkedin, label: "LinkedIn" },
  { icon: Send, label: "Telegram" },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AboutPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  return (
    <div className="overflow-x-clip">
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden px-5 pt-32 pb-24 sm:px-8 sm:pt-40">
        <div className="grain absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-radial-gold" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal>
            <p className="kicker mb-5 inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" />
              Về chúng tôi
            </p>
          </Reveal>

          <Reveal delay={90}>
            <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-6xl">
              Biến giao dịch từ canh bạc thành{" "}
              <span className="text-gold-gradient">một nghề có hệ thống</span>.
            </h1>
          </Reveal>

          <Reveal delay={180}>
            <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-sand">
              Trader Community là học viện & cộng đồng giáo dục tài chính, ra đời cho những người tin rằng kỷ luật quan trọng hơn may mắn. Sứ mệnh của chúng tôi: đồng hành cùng bạn từ con số 0 đến tư duy giao dịch độc lập, minh bạch và bền vững.
            </p>
          </Reveal>

          <Reveal delay={270}>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button onClick={openZalo} className="btn-gold w-full text-base sm:w-auto">
                <MessageCircle className="h-5 w-5" />
                Tham gia
              </button>
              <Link to="/khoa-hoc" className="btn-outline w-full text-base sm:w-auto">
                Xem khóa học
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={360}>
            <p className="mt-6 text-xs text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ STORY / KHỞI NGUỒN ============ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="grid items-start gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="kicker mb-3">Khởi nguồn</p>
            <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
              Bắt đầu từ một cuốn nhật ký giao dịch
            </h2>
          </Reveal>

          <Reveal delay={120}>
            <div className="space-y-5 text-base leading-relaxed text-sand">
              <p>
                Trader Community không sinh ra trong một văn phòng hào nhoáng. Nó bắt đầu từ một nhóm nhỏ những người trẻ chán cảnh chạy theo tín hiệu, mệt mỏi vì những lời hứa làm giàu nhanh, và quyết định ghi lại trung thực mọi giao dịch của mình — cả thắng lẫn thua.
              </p>
              <p>
                Chúng tôi nhận ra điều khác biệt giữa người sống được với thị trường và người rời bỏ nó không nằm ở một chỉ báo bí mật, mà ở{" "}
                <span className="text-cream">kỷ luật và quản trị rủi ro</span>
                . Từ niềm tin đó, một lộ trình bài bản được hình thành — đặt nền móng cho học viện hôm nay.
              </p>
              <p>
                Đến nay, hàng nghìn học viên đã đi qua lộ trình này. Điều chúng tôi tự hào nhất không phải con số, mà là cách mỗi người học cách tự đứng vững, tự ra quyết định và tự chịu trách nhiệm với hành trình của mình.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3">
              {STORY_STATS.map((s, i) => (
                <Reveal key={s.label} delay={(i % 3) * 90}>
                  <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-5 text-center transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift">
                    <div className="font-mono text-2xl font-semibold text-gold-300 sm:text-3xl">
                      {s.value}
                    </div>
                    <div className="mt-2 text-xs leading-snug text-ash">{s.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ GIÁ TRỊ CỐT LÕI ============ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Giá trị cốt lõi</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Bốn nguyên tắc định hình mọi quyết định
          </h2>
          <p className="mt-5 text-base leading-relaxed text-sand">
            Chúng không phải khẩu hiệu treo tường. Đây là bộ lọc mà mọi bài giảng, mọi lời khuyên và mọi giao dịch trong cộng đồng đều phải đi qua.
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={(i % 3) * 90}>
              <article className="group h-full rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/30 bg-ink-850 text-gold-300 transition-colors duration-500 group-hover:border-gold-400/60">
                  <v.icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-cream">
                  {v.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-sand">{v.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ ĐỘI NGŨ HUẤN LUYỆN ============ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Đội ngũ huấn luyện</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Những người đã đi qua thị trường thật
          </h2>
          <p className="mt-5 text-base leading-relaxed text-sand">
            Mentor của chúng tôi không dạy lý thuyết suông. Họ là những trader thực chiến, từng trả giá cho bài học của mình và chọn truyền lại để bạn đi nhanh hơn.
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MENTORS.map((m, i) => (
            <Reveal key={m.name} delay={(i % 3) * 90}>
              <article className="group flex h-full flex-col rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <div className="flex items-center gap-4">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gold-grad font-display text-xl font-extrabold text-cocoa shadow-gold-sm ring-2 ring-gold-400/30 ring-offset-2 ring-offset-ink-900">
                    {m.initials}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-cream">
                      {m.name}
                    </h3>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-gold-400">
                      {m.role}
                    </p>
                  </div>
                </div>
                <p className="mt-5 flex-1 text-sm leading-relaxed text-sand">{m.bio}</p>
                <div className="mt-6 flex items-center gap-2 border-t border-gold-400/10 pt-5">
                  {SOCIALS.map((s) => (
                    <a
                      key={s.label}
                      href="#"
                      aria-label={`${m.name} trên ${s.label}`}
                      className="grid h-9 w-9 place-items-center rounded-pill border border-gold-400/15 text-ash transition-all duration-300 hover:border-gold-400/50 hover:text-gold-300"
                    >
                      <s.icon className="h-4 w-4" strokeWidth={1.8} />
                    </a>
                  ))}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ CỘT MỐC / TIMELINE ============ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Hành trình</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Những cột mốc đáng nhớ
          </h2>
        </Reveal>

        <ol className="relative space-y-4">
          <span
            className="pointer-events-none absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-gold-400/40 via-gold-400/20 to-transparent sm:left-[calc(8rem+7px)]"
            aria-hidden="true"
          />
          {TIMELINE.map((item, i) => (
            <Reveal key={item.year} delay={(i % 3) * 90}>
              <li className="relative grid gap-4 pl-9 sm:grid-cols-[8rem_1fr] sm:gap-8 sm:pl-0">
                <div className="flex items-center sm:justify-end">
                  <span
                    className="absolute left-0 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-ink-950 sm:left-[8rem]"
                    aria-hidden="true"
                  >
                    <span className="h-2 w-2 rounded-full bg-gold-400 shadow-gold-sm" />
                  </span>
                  <time className="font-mono text-2xl font-semibold text-gold-300">
                    {item.year}
                  </time>
                </div>
                <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-7 transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-cream">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-sand">{item.desc}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ============ STAT BAND ============ */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900 p-8 sm:p-12">
            <div className="pointer-events-none absolute inset-0 bg-radial-gold" aria-hidden="true" />
            <div className="relative grid grid-cols-2 gap-8 text-center lg:grid-cols-4">
              {BAND_STATS.map((s, i) => (
                <Reveal key={s.label} delay={(i % 3) * 90}>
                  <div>
                    <div className="font-mono text-4xl font-semibold text-gold-gradient sm:text-5xl">
                      {s.value}
                    </div>
                    <div className="mt-3 text-xs uppercase tracking-wider text-ash">
                      {s.label}
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ============ CTA CUỐI ============ */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900 p-8 text-center sm:p-14">
            <div className="grain absolute inset-0" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 bg-radial-gold" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl">
              <Quote className="mx-auto h-8 w-8 text-gold-400/50" aria-hidden="true" />
              <h2 className="mt-5 font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                Sẵn sàng giao dịch với{" "}
                <span className="text-gold-gradient">tư duy của một người chuyên nghiệp</span>?
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-sand">
                Tham gia cộng đồng để bắt đầu lộ trình từ con số 0, được mentor đồng hành và học cùng những người nghiêm túc như bạn.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <button onClick={openZalo} className="btn-gold w-full text-base sm:w-auto">
                  <MessageCircle className="h-5 w-5" />
                  Tham gia qua Zalo
                </button>
                <Link to="/khoa-hoc" className="btn-outline w-full text-base sm:w-auto">
                  Xem khóa học
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                </Link>
              </div>
              <p className="mt-6 text-xs text-ash">
                Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
              </p>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
