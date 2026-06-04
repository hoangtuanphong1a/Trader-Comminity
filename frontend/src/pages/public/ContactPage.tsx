import { useState, FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import {
  MessageCircle,
  Mail,
  Clock,
  MapPin,
  Send,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  Phone,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import Reveal from "../../components/ui/Reveal";

/** Quick-glance contact channels rendered in the right-hand info card. */
const CHANNELS = [
  {
    icon: MessageCircle,
    label: "Zalo cộng đồng",
    value: "Phản hồi nhanh nhất • 8h–22h",
    detail: "Nhắn tin trực tiếp với đội ngũ hỗ trợ",
  },
  {
    icon: Mail,
    label: "Email",
    value: "support@tradercommunity.vn",
    detail: "Dành cho yêu cầu hợp tác & doanh nghiệp",
  },
  {
    icon: Phone,
    label: "Hotline",
    value: "1900 0000 (nhánh 2)",
    detail: "Hỗ trợ kỹ thuật & tài khoản học viên",
  },
  {
    icon: Clock,
    label: "Giờ hỗ trợ",
    value: "Thứ 2 – Chủ nhật",
    detail: "08:00 – 22:00 (giờ Việt Nam)",
  },
];

/** Trust signals shown beneath the hero to reassure first-time visitors. */
const TRUST = [
  { icon: Sparkles, stat: "< 2 giờ", label: "Thời gian phản hồi trung bình" },
  { icon: ShieldCheck, stat: "100%", label: "Bảo mật thông tin liên hệ" },
  { icon: MessageCircle, stat: "10.000+", label: "Thành viên đang đồng hành" },
];

/** Frequently asked questions surfaced as native disclosure elements. */
const FAQS = [
  {
    q: "Tôi chưa biết gì về trading, liên hệ có được hỗ trợ không?",
    a: "Hoàn toàn được. Đội ngũ sẽ tư vấn lộ trình phù hợp cho người mới bắt đầu từ con số 0, kèm tài liệu nền tảng miễn phí trước khi bạn quyết định tham gia khóa học.",
  },
  {
    q: "Sau khi gửi liên hệ, bao lâu tôi sẽ nhận được phản hồi?",
    a: "Thông thường trong vòng 2 giờ làm việc. Vào khung giờ cao điểm hoặc ngoài giờ hành chính, chúng tôi sẽ phản hồi chậm nhất trong vòng 24 giờ qua email hoặc Zalo.",
  },
  {
    q: "Tôi muốn hợp tác hoặc đào tạo cho doanh nghiệp thì liên hệ thế nào?",
    a: "Bạn vui lòng gửi yêu cầu qua email support@tradercommunity.vn với tiêu đề “Hợp tác doanh nghiệp”. Bộ phận đối tác sẽ liên hệ lại để trao đổi chi tiết về chương trình riêng.",
  },
];

/** Public "Contact" marketing page — rendered inside PublicLayout. */
export default function ContactPage() {
  const { openZalo } = useOutletContext<{ openZalo: () => void }>();

  const [hoTen, setHoTen] = useState("");
  const [email, setEmail] = useState("");
  const [noiDung, setNoiDung] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!hoTen.trim() || !email.trim() || !noiDung.trim()) {
      toast.error("Vui lòng điền đầy đủ họ tên, email và nội dung.");
      return;
    }
    toast.success("Đã gửi! Chúng tôi sẽ phản hồi sớm.");
    setHoTen("");
    setEmail("");
    setNoiDung("");
  };

  const inputClass =
    "w-full rounded-xl border border-gold-400/15 bg-ink-800/70 px-4 py-3 text-cream placeholder-ash/60 transition-colors focus:border-gold-400/70 focus:outline-none focus:ring-2 focus:ring-gold-400/15";

  return (
    <div>
      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-5 pt-32 pb-20 sm:px-8 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-radial-gold opacity-70" />
        <div className="grain pointer-events-none absolute inset-0" />

        <Reveal className="relative max-w-3xl">
          <p className="kicker mb-4">Liên hệ với chúng tôi</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tightest text-cream sm:text-6xl">
            Một câu hỏi đúng lúc <br className="hidden sm:block" />
            có thể{" "}
            <span className="text-gold-gradient">đổi hướng đi</span> của bạn.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-sand">
            Bạn cần tư vấn lộ trình học, muốn tham gia cộng đồng, hay có đề xuất hợp tác? Đội ngũ
            Trader Community luôn sẵn sàng lắng nghe và đồng hành cùng bạn — một cách rõ ràng, tận
            tâm và không vòng vo.
          </p>
        </Reveal>

        <Reveal delay={120} className="relative mt-12">
          <div className="grid gap-4 sm:grid-cols-3">
            {TRUST.map((item, i) => (
              <div
                key={item.label}
                className="flex items-center gap-4 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6 transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift hover:-translate-y-1"
                style={{ animationDelay: `${(i % 3) * 90}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-gold-400/20 bg-ink-850 text-gold-400">
                  <item.icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="font-mono text-xl font-semibold text-cream">{item.stat}</p>
                  <p className="text-sm text-ash">{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ──────────────────── FORM + INFO GRID ──────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* LEFT — contact form */}
          <Reveal>
            <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:border-gold-400/30 sm:p-10">
              <p className="kicker mb-3">Gửi lời nhắn</p>
              <h2 className="font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
                Để lại thông tin
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-sand">
                Điền vào biểu mẫu dưới đây và chúng tôi sẽ liên hệ lại với bạn trong thời gian sớm
                nhất.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="hoTen"
                    className="mb-2 block text-sm font-medium text-cream"
                  >
                    Họ và tên <span className="text-gold-400">*</span>
                  </label>
                  <input
                    id="hoTen"
                    type="text"
                    required
                    value={hoTen}
                    onChange={(e) => setHoTen(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className={inputClass}
                    autoComplete="name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-cream"
                  >
                    Email <span className="text-gold-400">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@email.com"
                    className={inputClass}
                    autoComplete="email"
                  />
                </div>

                <div>
                  <label
                    htmlFor="noiDung"
                    className="mb-2 block text-sm font-medium text-cream"
                  >
                    Nội dung <span className="text-gold-400">*</span>
                  </label>
                  <textarea
                    id="noiDung"
                    required
                    rows={5}
                    value={noiDung}
                    onChange={(e) => setNoiDung(e.target.value)}
                    placeholder="Chia sẻ câu hỏi hoặc mong muốn của bạn..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <button type="submit" className="btn-gold w-full py-3.5 text-base">
                  <Send className="h-5 w-5" strokeWidth={2.2} />
                  Gửi liên hệ
                </button>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-ash">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold-400/70"
                    strokeWidth={1.8}
                  />
                  Thông tin của bạn được bảo mật tuyệt đối và chỉ dùng để phản hồi yêu cầu liên hệ.
                  Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
                </p>
              </form>
            </div>
          </Reveal>

          {/* RIGHT — info card */}
          <Reveal delay={120}>
            <div className="flex h-full flex-col gap-6">
              <div className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 transition-all duration-500 hover:border-gold-400/30 sm:p-10">
                <p className="kicker mb-3">Kênh liên hệ</p>
                <h2 className="font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
                  Kết nối trực tiếp
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-sand">
                  Chọn kênh phù hợp nhất với bạn — chúng tôi luôn có người túc trực trong giờ hỗ
                  trợ.
                </p>

                <ul className="mt-8 space-y-4">
                  {CHANNELS.map((c) => (
                    <li
                      key={c.label}
                      className="flex items-start gap-4 rounded-2xl border border-gold-400/10 bg-ink-850/60 p-4 transition-colors hover:border-gold-400/30"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold-400/20 bg-ink-800 text-gold-400">
                        <c.icon className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-xs uppercase tracking-wider text-ash">
                          {c.label}
                        </p>
                        <p className="mt-0.5 truncate font-medium text-cream">{c.value}</p>
                        <p className="mt-0.5 text-sm text-sand">{c.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Zalo CTA card */}
              <div className="relative overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-900 p-8 sm:p-10">
                <div className="absolute inset-0 bg-radial-gold opacity-80" />
                <div className="relative">
                  <h3 className="font-display text-2xl font-semibold tracking-tightest text-cream sm:text-3xl">
                    Cần phản hồi{" "}
                    <span className="text-gold-gradient">ngay</span>?
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-sand">
                    Mở Zalo để nhắn tin trực tiếp và nhận tài khoản truy cập cộng đồng cùng đội ngũ
                    huấn luyện.
                  </p>
                  <button
                    onClick={openZalo}
                    className="btn-gold mt-6 text-base"
                  >
                    <MessageCircle className="h-5 w-5" strokeWidth={2.2} />
                    Mở Zalo
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                  </button>
                  <p className="mt-4 text-xs leading-relaxed text-ash/80">
                    Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────────────────────── MAP ───────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Reveal className="mb-10">
          <p className="kicker mb-3">Vị trí</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Tìm chúng tôi
          </h2>
          <p className="mt-3 max-w-2xl text-sand">
            Văn phòng cộng đồng đặt tại trung tâm thành phố — bạn có thể đặt lịch hẹn trực tiếp qua
            Zalo trước khi ghé thăm.
          </p>
        </Reveal>

        <Reveal delay={90}>
          <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-3xl border border-gold-400/15 bg-gradient-to-br from-ink-900 via-ink-850 to-ink-950 sm:h-96">
            <div className="absolute inset-0 bg-radial-gold opacity-60" />
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #e1c37c 1px, transparent 1px), linear-gradient(to bottom, #e1c37c 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
              aria-hidden="true"
            />
            <div className="relative flex flex-col items-center text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full border border-gold-400/30 bg-ink-900/80 text-gold-400 shadow-gold-sm">
                <MapPin className="h-7 w-7" strokeWidth={1.8} />
              </span>
              <p className="mt-4 font-display text-xl font-semibold tracking-tightest text-cream">
                Trader Community HQ
              </p>
              <p className="mt-1 text-sm text-sand">
                Tầng 12, Tòa nhà Tài chính, Quận 1, TP. Hồ Chí Minh
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ───────────────────────── FAQ ───────────────────────── */}
      <section className="mx-auto max-w-3xl px-5 pb-28 sm:px-8">
        <Reveal className="mb-10">
          <p className="kicker mb-3">Câu hỏi thường gặp</p>
          <h2 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
            Trước khi bạn liên hệ
          </h2>
        </Reveal>

        <div className="space-y-4">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={(i % 3) * 90}>
              <details className="group rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6 transition-all duration-500 open:border-gold-400/30 hover:border-gold-400/30 sm:p-8">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-display text-lg font-medium tracking-tightest text-cream marker:hidden">
                  <span className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-1 h-5 w-5 shrink-0 text-gold-400"
                      strokeWidth={1.8}
                    />
                    {f.q}
                  </span>
                  <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold-400/20 text-gold-400 transition-transform duration-300 group-open:rotate-45">
                    <span className="text-lg leading-none">+</span>
                  </span>
                </summary>
                <p className="mt-4 pl-8 text-sm leading-relaxed text-sand">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120} className="mt-10">
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <h3 className="font-display text-xl font-semibold tracking-tightest text-cream">
                Vẫn còn thắc mắc?
              </h3>
              <p className="mt-1 text-sm text-sand">
                Nhắn tin cho đội ngũ qua Zalo để được giải đáp trực tiếp.
              </p>
            </div>
            <button onClick={openZalo} className="btn-outline shrink-0">
              <MessageCircle className="h-5 w-5" strokeWidth={2} />
              Hỏi qua Zalo
            </button>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
