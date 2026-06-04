import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ShieldCheck, ShieldX, Search, Download, Loader2 } from "lucide-react";
import { verify, pdfUrl } from "../../services/certificates";
import type { CertificateVerification } from "../../types";

export default function VerifyCertificatePage() {
  const { code: codeParam } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(codeParam ?? "");
  const [result, setResult] = useState<CertificateVerification | null>(null);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  const run = useCallback(async (code: string) => {
    setLoading(true);
    setChecked(false);
    try {
      setResult(await verify(code.trim()));
    } catch {
      setResult({ valid: false });
    } finally {
      setLoading(false);
      setChecked(true);
    }
  }, []);

  useEffect(() => {
    if (codeParam) {
      setInput(codeParam);
      run(codeParam);
    }
  }, [codeParam, run]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const code = input.trim();
    if (!code) return;
    navigate(`/verify/${encodeURIComponent(code)}`);
    run(code);
  };

  const cert = result?.valid ? result.certificate : undefined;

  return (
    <section className="grain relative min-h-screen overflow-hidden px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
      <div className="absolute inset-0 bg-radial-gold" aria-hidden />
      <div className="relative mx-auto max-w-2xl">
        <p className="kicker mb-3">Xác thực</p>
        <h1 className="font-display text-4xl font-semibold tracking-tightest text-cream sm:text-5xl">
          Xác thực chứng chỉ
        </h1>
        <p className="mt-4 text-sand">
          Nhập mã chứng chỉ (ví dụ <span className="font-mono text-gold-300">TC-26-XXXXXX</span>) để kiểm tra tính hợp lệ.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập mã chứng chỉ"
            className="flex-1 rounded-xl border border-gold-400/15 bg-ink-800/70 px-4 py-3 font-mono text-cream placeholder-ash/60 focus:border-gold-400/70 focus:outline-none focus:ring-2 focus:ring-gold-400/15"
          />
          <button type="submit" disabled={loading} className="btn-gold disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Kiểm tra
          </button>
        </form>

        {checked && !loading && (
          <div className="mt-8">
            {cert ? (
              <div className="overflow-hidden rounded-3xl border border-gold-400/20 bg-ink-900/70 p-7 shadow-lift">
                <div className="mb-5 flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-grad text-cocoa">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-lg font-semibold text-cream">Chứng chỉ hợp lệ</p>
                    <p className="font-mono text-xs text-gold-300">{cert.code}</p>
                  </div>
                </div>
                <dl className="space-y-3 border-t border-gold-400/10 pt-5 text-sm">
                  <div className="flex gap-3">
                    <dt className="w-28 shrink-0 text-ash">Người sở hữu</dt>
                    <dd className="text-cream">{cert.user.fullName}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-28 shrink-0 text-ash">Khóa học</dt>
                    <dd className="text-cream">{cert.course.title}</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-28 shrink-0 text-ash">Ngày cấp</dt>
                    <dd className="text-cream">{new Date(cert.issuedAt).toLocaleDateString("vi-VN")}</dd>
                  </div>
                </dl>
                <a
                  href={pdfUrl(cert.code)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline mt-6 text-sm"
                >
                  <Download className="h-4 w-4" />
                  Xem bản PDF
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-3xl border border-red-500/25 bg-red-500/5 p-6">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-500/15 text-red-300">
                  <ShieldX className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-lg font-semibold text-cream">Không hợp lệ</p>
                  <p className="text-sm text-sand">
                    Không tìm thấy chứng chỉ với mã này. Hãy kiểm tra lại mã.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
