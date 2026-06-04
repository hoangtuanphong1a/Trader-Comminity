import { Link } from "react-router-dom";
import { Mail, Phone, Clock, Award, GraduationCap } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import AvatarUploader from "../../components/account/AvatarUploader";
import ProfileForm from "../../components/account/ProfileForm";
import ChangePasswordForm from "../../components/account/ChangePasswordForm";
import TwoFactorPanel from "../../components/account/TwoFactorPanel";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6 sm:p-7">
      <h2 className="mb-5 font-display text-lg font-semibold tracking-tightest text-cream">{title}</h2>
      {children}
    </section>
  );
}

function MetaPill({ icon: Icon, value }: { icon: typeof Mail; value?: string }) {
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-pill border border-gold-400/12 bg-ink-800/60 px-3 py-1.5 text-xs text-sand">
      <Icon className="h-3.5 w-3.5 text-gold-400" />
      {value}
    </span>
  );
}

export default function AccountPage() {
  const { user } = useAuth();
  const joined = user?.createdAt ? new Date(user.createdAt).toLocaleDateString("vi-VN") : undefined;
  const lastLogin = user?.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleString("vi-VN")
    : undefined;
  const roleLabel = user?.role === "admin" ? "Quản trị" : "Học viên";

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        {/* Portfolio hero */}
        <div className="grain relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900/70 px-6 py-10 text-center shadow-lift">
          <div className="absolute inset-0 bg-radial-gold" aria-hidden />
          <div className="relative flex flex-col items-center">
            <AvatarUploader />
            <h1 className="mt-6 font-display text-3xl font-semibold tracking-tightest text-cream sm:text-4xl">
              {user?.fullName}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <span className="rounded-pill bg-gold-grad px-3 py-1 text-xs font-semibold text-cocoa">
                {roleLabel}
              </span>
              <span className="font-mono text-xs text-ash">@{user?.username}</span>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <MetaPill icon={Mail} value={user?.email} />
              <MetaPill icon={Phone} value={user?.phone} />
              <MetaPill icon={Clock} value={joined ? `Tham gia ${joined}` : undefined} />
              <MetaPill icon={GraduationCap} value={lastLogin ? `Đăng nhập ${lastLogin}` : undefined} />
            </div>
          </div>
        </div>

        {/* Edit profile + security */}
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          <Card title="Chỉnh sửa hồ sơ">
            <ProfileForm />
          </Card>

          <div className="space-y-6">
            <Card title="Đổi mật khẩu">
              <ChangePasswordForm />
            </Card>
            <Card title="Bảo mật nâng cao">
              <TwoFactorPanel />
            </Card>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/chung-chi" className="btn-outline text-sm">
            <Award className="h-4 w-4" />
            Chứng chỉ của tôi
          </Link>
          <Link
            to="/dashboard"
            className="text-sm text-sand underline-offset-2 hover:text-cream hover:underline"
          >
            ← Về khóa học của tôi
          </Link>
        </div>
      </div>
    </div>
  );
}
