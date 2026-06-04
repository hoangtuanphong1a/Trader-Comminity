import { MessageCircle, ArrowUpRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../ui/Logo";

interface Props {
  onRegister: () => void;
}

const COLS = [
  {
    title: "Học viện",
    links: [
      "Khóa học 100X",
      "Lộ trình từ số 0",
      "Thư viện video",
      "Cấp chứng chỉ",
    ],
  },
  {
    title: "Cộng đồng",
    links: [
      "Nhóm Zalo",
      "Lịch live",
      "Lời chứng thực",
      "Blog kiến thức",
    ],
  },
  {
    title: "Về chúng tôi",
    links: [
      "Câu chuyện",
      "Đội ngũ huấn luyện",
      "Dịch vụ doanh nghiệp",
      "Liên hệ",
    ],
  },
];

export default function SiteFooter({ onRegister }: Props) {
  return (
    <footer className="relative overflow-hidden border-t border-gold-400/10 bg-ink-950">
      <div className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

      {/* CTA band */}
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900 p-8 sm:p-12">
          <div className="absolute inset-0 bg-radial-gold" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="kicker mb-3">Sẵn sàng bắt đầu</p>
              <h3 className="font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl">
                Biến kiến thức thành{" "}
                <span className="text-gold-gradient">lợi thế giao dịch</span>{" "}
                của bạn.
              </h3>
            </div>
            <button onClick={onRegister} className="btn-gold shrink-0 text-base">
              <MessageCircle className="h-5 w-5" />
              Nhận tài khoản qua Zalo
            </button>
          </div>
        </div>
      </div>

      {/* Link grid */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-5 pb-12 sm:px-8 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <Logo size="lg" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ash">
            Học viện & cộng đồng trading — đồng hành cùng bạn từ con số 0 đến giao dịch kỷ luật, có hệ thống.
          </p>
        </div>

        {COLS.map((col) => (
          <div key={col.title}>
            <h4 className="kicker mb-4">{col.title}</h4>
            <ul className="space-y-3">
              {col.links.map((l) => (
                <li key={l}>
                  <a
                    href="#"
                    className="group inline-flex items-center gap-1 text-sm text-sand transition-colors hover:text-cream"
                  >
                    {l}
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gold-400/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-ash sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>{`© ${new Date().getFullYear()} Trader Community. Đồ án tốt nghiệp.`}</p>
          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 text-ash transition-colors hover:text-gold-300"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Xác thực chứng chỉ
          </Link>
          <p className="max-w-md text-ash/70">
            ⚠︎ Giao dịch tài chính tiềm ẩn rủi ro. Nội dung chỉ mang tính giáo dục, không phải lời khuyên đầu tư.
          </p>
        </div>
      </div>
    </footer>
  );
}
