import { Clock } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import Reveal from "../components/ui/Reveal";
import ProfileForm from "../components/account/ProfileForm";
import ChangePasswordForm from "../components/account/ChangePasswordForm";
import TwoFactorPanel from "../components/account/TwoFactorPanel";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6">
      <h2 className="mb-5 font-display text-lg font-semibold tracking-tightest text-cream">{title}</h2>
      {children}
    </section>
  );
}

export default function AccountPage() {
  const { user } = useAuth();
  const lastLogin = user?.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleString("vi-VN")
    : "—";
  const created = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("vi-VN")
    : "—";

  return (
    <div>
      <Reveal className="mb-6">
        <p className="kicker mb-2">Tài khoản</p>
        <h1 className="font-display text-2xl font-semibold tracking-tightest text-cream sm:text-3xl">
          Hồ sơ &amp; bảo mật
        </h1>
      </Reveal>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Left: profile */}
        <Reveal>
          <Card title="Hồ sơ quản trị viên">
            <ProfileForm />
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 border-t border-gold-400/10 pt-4 text-xs text-ash">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Đăng nhập gần nhất: <span className="text-sand">{lastLogin}</span>
              </span>
              <span>
                Tạo lúc: <span className="text-sand">{created}</span>
              </span>
            </div>
          </Card>
        </Reveal>

        {/* Right: security stack */}
        <div className="space-y-6">
          <Reveal delay={90}>
            <Card title="Đổi mật khẩu">
              <ChangePasswordForm />
            </Card>
          </Reveal>

          <Reveal delay={140}>
            <Card title="Bảo mật nâng cao">
              <TwoFactorPanel />
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
