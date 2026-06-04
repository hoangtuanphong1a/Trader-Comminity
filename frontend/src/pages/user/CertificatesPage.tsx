import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Download, ShieldCheck, BookOpen } from "lucide-react";
import { listMine, pdfUrl } from "../../services/certificates";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "sonner";
import Reveal from "../../components/ui/Reveal";
import type { Certificate } from "../../types";

export default function CertificatesPage() {
  const [items, setItems] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMine()
      .then(setItems)
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <p className="kicker mb-3">Thành tựu</p>
        <h1 className="mb-2 font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
          Chứng chỉ của tôi
        </h1>
        <p className="mb-10 text-sand">Chứng chỉ được cấp khi bạn hoàn thành 100% một khóa học.</p>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl border border-gold-400/10 bg-ink-900/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-gold-400/10 bg-ink-900/60 py-20 text-center">
            <Award className="mx-auto mb-4 h-14 w-14 text-gold-600/50" />
            <p className="text-ash">Bạn chưa có chứng chỉ nào. Hoàn thành một khóa học để nhận chứng chỉ.</p>
            <Link to="/dashboard" className="btn-outline mt-6 text-sm">
              <BookOpen className="h-4 w-4" />
              Tới khóa học của tôi
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {items.map((c, i) => (
              <Reveal key={c.id} delay={(i % 2) * 90}>
                <div className="group relative overflow-hidden rounded-3xl border border-gold-400/15 bg-gradient-to-br from-ink-800/80 to-ink-950 p-6 shadow-lift">
                  <div className="absolute inset-0 bg-radial-gold opacity-60" aria-hidden />
                  <div className="relative">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-grad text-cocoa">
                        <Award className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-kicker text-gold-300">
                        {c.code}
                      </span>
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-kicker text-ash">Khóa học</p>
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-cream">
                      {c.course.title}
                    </h3>
                    <p className="mt-2 text-xs text-sand">
                      {`Cấp ngày ${new Date(c.issuedAt).toLocaleDateString("vi-VN")}`}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <a
                        href={pdfUrl(c.code)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold px-4 py-2 text-sm"
                      >
                        <Download className="h-4 w-4" />
                        Tải PDF
                      </a>
                      <Link to={`/verify/${encodeURIComponent(c.code)}`} className="btn-outline px-4 py-2 text-sm">
                        <ShieldCheck className="h-4 w-4" />
                        Xác thực
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
