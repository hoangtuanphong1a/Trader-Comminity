import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  GraduationCap,
  UserCheck,
  Presentation,
  FileText,
  Check,
  PhoneCall,
  MessageCircle,
  ShieldCheck,
  Target,
  Gauge,
  Sparkles,
  Building2,
  ClipboardList,
  Handshake,
  Rocket,
} from "lucide-react";
import Reveal from "../../components/ui/Reveal";

/* ------------------------------------------------------------------ data --- */

const SERVICES = [
  {
    icon: GraduationCap,
    title: "Đào tạo nội bộ",
    desc: "Chương trình huấn luyện giao dịch trọn gói cho đội nhóm, được thiết kế theo trình độ và mục tiêu thực tế của doanh nghiệp bạn.",
    points: [
      "Lộ trình từ nền tảng đến thực chiến",
      "Lớp riêng theo lịch của đội nhóm",
      "Tài liệu & bài tập bản quyền",
    ],
  },
  {
    icon: UserCheck,
    title: "Cố vấn 1-1",
    desc: "Đồng hành cá nhân hóa với chuyên gia: rà soát hệ thống giao dịch, sửa lỗi tư duy và quản trị vốn cho từng thành viên chủ chốt.",
    points: [
      "Phiên cố vấn định kỳ",
      "Review nhật ký giao dịch",
      "Kế hoạch cải thiện đo lường được",
    ],
  },
  {
    icon: Presentation,
    title: "Workshop chuyên đề",
    desc: "Buổi đào tạo tập trung theo chủ đề — Price Action, quản trị rủi ro, tâm lý giao dịch — phù hợp cho hội thảo nội bộ và sự kiện công ty.",
    points: [
      "Nội dung tùy biến theo chủ đề",
      "Tổ chức online hoặc tại văn phòng",
      "Bộ tài liệu tổng kết sau buổi",
    ],
  },
  {
    icon: FileText,
    title: "Xây dựng giáo trình",
    desc: "Biên soạn giáo trình & khung năng lực giao dịch riêng cho tổ chức, sẵn sàng triển khai trên hệ thống đào tạo nội bộ của bạn.",
    points: [
      "Khung năng lực theo cấp độ",
      "Bài giảng & quiz đánh giá",
      "Bàn giao trọn gói, có hỗ trợ",
    ],
  },
];

const PROCESS = [
  {
    no: "01",
    icon: PhoneCall,
    title: "Lắng nghe & khảo sát",
    desc: "Trao đổi để hiểu quy mô đội nhóm, trình độ hiện tại và mục tiêu kinh doanh bạn muốn đạt được.",
  },
  {
    no: "02",
    icon: ClipboardList,
    title: "Thiết kế lộ trình",
    desc: "Đề xuất chương trình, giáo trình và lịch học phù hợp — kèm cam kết đầu ra rõ ràng, có thể đo lường.",
  },
  {
    no: "03",
    icon: Handshake,
    title: "Triển khai & cố vấn",
    desc: "Tổ chức đào tạo cùng đội ngũ huấn luyện viên, theo sát từng thành viên qua bài tập và phiên cố vấn.",
  },
  {
    no: "04",
    icon: Rocket,
    title: "Đánh giá & đồng hành",
    desc: "Đo lường kết quả, bàn giao báo cáo và tiếp tục đồng hành để đội nhóm duy trì kỷ luật bền vững.",
  },
];

const WHY = [
  {
    icon: ShieldCheck,
    title: "Phương pháp có hệ thống",
    desc: "Khung đào tạo được chuẩn hóa qua hàng nghìn học viên — đặt kỷ luật và quản trị rủi ro lên hàng đầu.",
  },
  {
    icon: Target,
    title: "Cam kết đầu ra rõ ràng",
    desc: "Mỗi chương trình đi kèm tiêu chí năng lực và mốc đánh giá cụ thể, không học cho có.",
  },
  {
    icon: Gauge,
    title: "Tùy biến theo đội nhóm",
    desc: "Nội dung, lịch học và độ sâu được điều chỉnh đúng theo trình độ và mục tiêu của doanh nghiệp.",
  },
  {
    icon: Sparkles,
    title: "Cố vấn thực chiến",
    desc: "Huấn luyện viên là những trader đang giao dịch thực tế — chia sẻ kinh nghiệm chứ không chỉ lý thuyết.",
  },
  {
    icon: Building2,
    title: "Đồng hành dài hạn",
    desc: "Không dừng ở buổi học cuối — chúng tôi theo sát đội nhóm cho đến khi hình thành thói quen bền vững.",
  },
  {
    icon: GraduationCap,
    title: "Tài liệu bản quyền",
    desc: "Toàn bộ giáo trình, bài tập và công cụ được bàn giao để doanh nghiệp tự vận hành về sau.",
  },
];

interface Tier {
  name: string;
  tagline: string;
  desc: string;
  features: string[];
  cta: string;
  featured: boolean;
}

const TIERS: Tier[] = [
  {
    name: "Cơ bản",
    tagline: "Khởi đầu vững",
    desc: "Phù hợp đội nhóm nhỏ muốn xây nền tảng giao dịch kỷ luật trong thời gian ngắn.",
    features: [
      "Tối đa 10 thành viên",
      "Lộ trình nền tảng 6 buổi",
      "Bộ tài liệu & bài tập tiêu chuẩn",
      "1 buổi hỏi đáp tổng kết",
      "Nhóm hỗ trợ riêng trên Zalo",
    ],
    cta: "Yêu cầu tư vấn",
    featured: false,
  },
  {
    name: "Chuyên sâu",
    tagline: "Lựa chọn được ưa chuộng",
    desc: "Chương trình toàn diện cho đội nhóm vừa, kết hợp đào tạo nhóm và cố vấn cá nhân.",
    features: [
      "Tối đa 25 thành viên",
      "Lộ trình đầy đủ 12 buổi",
      "Cố vấn 1-1 cho thành viên chủ chốt",
      "2 workshop chuyên đề tùy chọn",
      "Review nhật ký giao dịch định kỳ",
      "Báo cáo đánh giá năng lực",
    ],
    cta: "Yêu cầu tư vấn",
    featured: true,
  },
  {
    name: "Tùy chỉnh",
    tagline: "Cho tổ chức lớn",
    desc: "Giải pháp may đo cho doanh nghiệp lớn cần xây dựng năng lực giao dịch quy mô.",
    features: [
      "Số lượng thành viên linh hoạt",
      "Giáo trình & khung năng lực riêng",
      "Đội ngũ huấn luyện viên chuyên trách",
      "Tích hợp hệ thống đào tạo nội bộ",
      "Cố vấn & đồng hành dài hạn",
      "Hợp đồng & cam kết đầu ra riêng",
    ],
    cta: "Liên hệ đội ngũ",
    featured: false,
  },
];

const PARTNERS = ["Alpha Capital", "Beta Group", "Sigma Fund", "Delta Invest", "Vertex", "Northwind"];

/* ------------------------------------------------------------- component --- */

export default function EnterprisePage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  return (
    <div>
      {/* ============================================================= HERO === */}
      <section className="relative overflow-hidden px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-radial-gold" aria-hidden="true" />
        <div className="grain pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl">
          <Reveal className="max-w-3xl">
            <p className="kicker mb-4">Dịch vụ doanh nghiệp</p>
            <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-6xl">
              Nâng tầm đội nhóm với chương trình{" "}
              <span className="text-gold-gradient">đào tạo & cố vấn giao dịch</span> may đo cho doanh nghiệp.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-sand">
              Trader Community đồng hành cùng các tổ chức tài chính, quỹ và đội nhóm chuyên nghiệp — xây dựng năng lực giao dịch kỷ luật, có hệ thống và đo lường được, ngay trong nội bộ của bạn.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/lien-he" className="btn-gold text-base">
                Yêu cầu tư vấn
                <ArrowUpRight className="h-5 w-5" strokeWidth={2.4} />
              </Link>
              <button onClick={openZalo} className="btn-outline text-base">
                <MessageCircle className="h-5 w-5" />
                Trao đổi qua Zalo
              </button>
            </div>
            <p className="mt-5 max-w-xl text-xs leading-relaxed text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </Reveal>

          {/* Stat strip */}
          <Reveal delay={120} className="mt-16">
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/10 sm:grid-cols-4">
              {[
                { k: "5.000+", label: "Học viên đã đào tạo" },
                { k: "40+", label: "Đội nhóm & tổ chức" },
                { k: "12", label: "Chuyên đề giảng dạy" },
                { k: "100%", label: "Giáo trình bản quyền" },
              ].map((s) => (
                <div key={s.label} className="bg-ink-900/80 px-6 py-7">
                  <p className="font-mono text-3xl font-semibold text-gold-300">{s.k}</p>
                  <p className="mt-1 text-sm text-sand">{s.label}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========================================================== SERVICES === */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Dịch vụ</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Bốn cách chúng tôi nâng cấp đội nhóm của bạn
          </h2>
          <p className="mt-5 text-base leading-relaxed text-sand">
            Từ đào tạo trọn gói đến cố vấn cá nhân hóa — mỗi dịch vụ đều được thiết kế để biến kiến thức thành kết quả giao dịch thực tế.
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={(i % 2) * 90}>
              <article className="group h-full rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <span className="inline-grid h-12 w-12 place-items-center rounded-2xl border border-gold-400/20 bg-ink-850 text-gold-300 transition-colors group-hover:border-gold-400/50">
                  <s.icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <h3 className="mt-6 font-display text-2xl font-semibold tracking-tightest text-cream">
                  {s.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-sand">{s.desc}</p>
                <ul className="mt-6 space-y-3">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-sm text-cream/90">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" strokeWidth={2.4} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* =========================================================== PROCESS === */}
      <section className="relative overflow-hidden border-y border-gold-400/10 bg-ink-900/40">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-12 max-w-2xl">
            <p className="kicker mb-3">Quy trình hợp tác</p>
            <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
              Bốn bước để triển khai trơn tru
            </h2>
            <p className="mt-5 text-base leading-relaxed text-sand">
              Một quy trình minh bạch, có cam kết — để doanh nghiệp luôn biết mình đang ở đâu trên hành trình.
            </p>
          </Reveal>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, i) => (
              <Reveal key={step.no} delay={(i % 4) * 90}>
                <div className="group relative h-full rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                  <span className="font-mono text-5xl font-semibold text-gold-400/25 transition-colors group-hover:text-gold-400/50">
                    {step.no}
                  </span>
                  <step.icon className="mt-4 h-7 w-7 text-gold-300" strokeWidth={1.8} />
                  <h3 className="mt-4 font-display text-xl font-semibold tracking-tightest text-cream">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-sand">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =============================================================== WHY === */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="kicker mb-3">Vì sao chọn chúng tôi</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Cam kết đầu ra, không chỉ là bài giảng
          </h2>
          <p className="mt-5 text-base leading-relaxed text-sand">
            Điều khác biệt nằm ở phương pháp có hệ thống, cố vấn thực chiến và sự đồng hành đến khi đội nhóm thật sự thay đổi.
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {WHY.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className="group flex h-full gap-4 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-7 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/40 hover:shadow-lift">
                <span className="inline-grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-gold-400/20 bg-ink-850 text-gold-300">
                  <f.icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold tracking-tightest text-cream">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-sand">{f.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============================================================ PRICING === */}
      <section className="relative overflow-hidden border-y border-gold-400/10 bg-ink-900/40">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <Reveal className="mb-12 max-w-2xl">
            <p className="kicker mb-3">Bảng gói dịch vụ</p>
            <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
              Chọn gói phù hợp quy mô đội nhóm
            </h2>
            <p className="mt-5 text-base leading-relaxed text-sand">
              Mỗi gói đều có thể tinh chỉnh theo nhu cầu. Liên hệ để nhận báo giá chi tiết và đề xuất lộ trình.
            </p>
          </Reveal>

          <div className="grid items-stretch gap-6 lg:grid-cols-3">
            {TIERS.map((tier, i) => (
              <Reveal key={tier.name} delay={(i % 3) * 90} className="h-full">
                <article
                  className={`relative flex h-full flex-col overflow-hidden rounded-3xl border p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-lift ${
                    tier.featured
                      ? "border-gold-400/60 bg-radial-gold shadow-gold-sm"
                      : "border-gold-400/12 bg-ink-900/70 hover:border-gold-400/40"
                  }`}
                >
                  {tier.featured && (
                    <span className="absolute right-6 top-6 inline-flex items-center gap-1.5 rounded-pill bg-gold-grad px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-cocoa">
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
                      Phổ biến
                    </span>
                  )}
                  <p className="kicker mb-3">{tier.tagline}</p>
                  <h3 className="font-display text-3xl font-semibold tracking-tightest text-cream">
                    {tier.name}
                  </h3>
                  <p className="mt-3 min-h-[3.5rem] text-sm leading-relaxed text-sand">{tier.desc}</p>

                  <div className="my-6 hairline" />

                  <ul className="flex-1 space-y-3.5">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-3 text-sm text-cream/90">
                        <span className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold-400/15 text-gold-300">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/lien-he"
                    className={`mt-8 ${tier.featured ? "btn-gold" : "btn-outline"} w-full justify-center text-sm`}
                  >
                    {tier.cta}
                    <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal delay={120}>
            <p className="mt-8 text-center text-xs leading-relaxed text-ash">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </Reveal>
        </div>
      </section>

      {/* =========================================================== PARTNERS === */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Reveal className="mb-10 text-center">
          <p className="kicker mb-3">Đối tác đồng hành</p>
          <h2 className="font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
            Được tin tưởng bởi các đội nhóm & tổ chức
          </h2>
        </Reveal>

        <Reveal delay={90}>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-gold-400/12 bg-gold-400/10 sm:grid-cols-3 lg:grid-cols-6">
            {PARTNERS.map((name) => (
              <div
                key={name}
                className="grid h-24 place-items-center bg-ink-900/80 px-4 transition-colors hover:bg-ink-850"
              >
                <span className="font-display text-base font-semibold tracking-tightest text-sand/70">
                  {name}
                </span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={150}>
          <p className="mt-4 text-center text-xs text-ash">
            Logo minh họa, đại diện cho các nhóm đối tác đào tạo.
          </p>
        </Reveal>
      </section>

      {/* ================================================================ CTA === */}
      <section className="mx-auto max-w-7xl px-5 pb-28 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900 p-8 sm:p-14">
            <div className="pointer-events-none absolute inset-0 bg-radial-gold" aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="kicker mb-3">Bắt đầu hợp tác</p>
                <h2 className="font-display text-3xl font-semibold leading-tight tracking-tightest text-cream sm:text-4xl">
                  Sẵn sàng xây dựng năng lực giao dịch cho{" "}
                  <span className="text-gold-gradient">đội nhóm của bạn?</span>
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-sand">
                  Để lại yêu cầu — đội ngũ Trader Community sẽ tư vấn lộ trình và gửi đề xuất riêng cho doanh nghiệp bạn trong vòng 24 giờ làm việc.
                </p>
                <p className="mt-4 text-xs leading-relaxed text-ash">
                  Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
                </p>
              </div>
              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
                <Link to="/lien-he" className="btn-gold justify-center text-base">
                  Yêu cầu tư vấn
                  <ArrowUpRight className="h-5 w-5" strokeWidth={2.4} />
                </Link>
                <button onClick={openZalo} className="btn-outline justify-center text-base">
                  <MessageCircle className="h-5 w-5" />
                  Liên hệ qua Zalo
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
