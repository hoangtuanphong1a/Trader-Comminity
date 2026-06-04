import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { toast } from "sonner";
import { getErrorMessage } from "../../utils/errorMessage";
import Reveal from "../../components/ui/Reveal";
import Select from "../../components/ui/Select";
import {
  Users,
  BookOpen,
  Video,
  Award,
  LogIn,
  CheckCircle2,
  TrendingUp,
  GraduationCap,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import KpiCard from "./KpiCard";
import ProgressDonut from "./ProgressDonut";
import type { Overview, Timeseries, TopCourse } from "./types";

const CHART_GRID = "rgba(225,195,124,0.10)";
const CHART_AXIS = "#8a8475";
const TOOLTIP_STYLE = {
  background: "#0d0c0a",
  border: "1px solid rgba(225,195,124,0.2)",
  borderRadius: 12,
  color: "#f4efe3",
} as const;

export default function AdminDashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [timeseries, setTimeseries] = useState<Timeseries | null>(null);
  const [topCourses, setTopCourses] = useState<TopCourse[]>([]);
  const [days, setDays] = useState(30);

  useEffect(() => {
    api
      .get<Overview>("/admin/dashboard/overview")
      .then((res) => setOverview(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
    api
      .get<TopCourse[]>("/admin/dashboard/top-courses")
      .then((res) => setTopCourses(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .get<Timeseries>(`/admin/dashboard/timeseries?days=${days}`)
      .then((res) => setTimeseries(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [days]);

  const kpis = [
    {
      icon: Users,
      label: "Người dùng",
      value: overview?.userCount ?? 0,
      sub: `${overview?.activeUserCount ?? 0} đang hoạt động`,
      to: "/admin/users",
    },
    {
      icon: BookOpen,
      label: "Khóa học",
      value: overview?.courseCount ?? 0,
      sub: `${overview?.activeCourseCount ?? 0} đang hiển thị`,
      to: "/admin/courses",
    },
    {
      icon: Video,
      label: "Bài giảng",
      value: overview?.videoCount ?? 0,
      sub: "tổng số video",
      to: "/admin/courses",
    },
    {
      icon: Award,
      label: "Lượt ghi danh",
      value: overview?.enrollmentCount ?? 0,
      sub: "học viên vào khóa",
      to: "/admin/enrollments",
    },
    {
      icon: LogIn,
      label: "Đăng nhập 24h",
      value: overview?.recentLogins24h ?? 0,
      sub: "lượt gần đây",
      to: undefined,
    },
    {
      icon: CheckCircle2,
      label: "Khóa hoàn thành",
      value: overview?.completedCourses ?? 0,
      sub: "lượt học xong",
      to: "/admin/enrollments",
    },
  ];

  const completionRate =
    overview && overview.enrollmentCount > 0
      ? Math.round((overview.completedCourses / overview.enrollmentCount) * 100)
      : 0;

  const usersSeries = (timeseries?.newUsers ?? []).map((p, i) => ({
    date: p.date.slice(5),
    "User mới": p.count,
    "Đăng nhập": timeseries?.logins[i]?.count ?? 0,
  }));

  const learnSeries = (timeseries?.videoWatches ?? []).map((p, i) => ({
    date: p.date.slice(5),
    "Video": p.count,
    "Hoàn thành khóa": timeseries?.courseCompletions[i]?.count ?? 0,
  }));

  return (
    <div>
      {/* Header */}
      <Reveal className="mb-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="kicker mb-2">Tổng quan</p>
            <h1 className="font-display text-2xl font-semibold tracking-tightest text-cream sm:text-3xl">
              Dashboard
            </h1>
          </div>
          <Select
            ariaLabel="Khoảng thời gian"
            className="min-w-[140px] rounded-pill px-4 py-2 text-sm"
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
            options={[
              { value: "7", label: "7 ngày qua" },
              { value: "14", label: "14 ngày qua" },
              { value: "30", label: "30 ngày qua" },
              { value: "60", label: "60 ngày qua" },
              { value: "90", label: "90 ngày qua" },
            ]}
          />
        </div>
      </Reveal>

      {/* Framed dashboard panel (mockup style) */}
      <div className="grain relative overflow-hidden rounded-[28px] border border-gold-400/15 bg-ink-900/80 p-4 shadow-lift sm:p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* KPI row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-12 lg:grid-cols-6 lg:gap-4">
            {kpis.map((k, i) => (
              <Reveal key={k.label} delay={(i % 6) * 70}>
                <KpiCard icon={k.icon} label={k.label} value={k.value} sub={k.sub} to={k.to} />
              </Reveal>
            ))}
          </div>

          {/* Area chart — users & logins */}
          <Reveal className="lg:col-span-8">
            <div className="h-full rounded-2xl border border-gold-400/10 bg-ink-850/70 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-sm font-semibold text-cream">
                  <Activity className="h-4 w-4 text-gold-400" /> Người dùng &amp; đăng nhập
                </p>
                <span className="font-mono text-[10px] uppercase tracking-kicker text-ash">
                  {days} ngày
                </span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={usersSeries} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e1c37c" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#e1c37c" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gLogins" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#b8923f" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#b8923f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="date" stroke={CHART_AXIS} fontSize={11} tickLine={false} />
                  <YAxis stroke={CHART_AXIS} fontSize={11} allowDecimals={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: CHART_GRID }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: CHART_AXIS }} />
                  <Area
                    type="monotone"
                    dataKey="User mới"
                    stroke="#e1c37c"
                    strokeWidth={2.4}
                    fill="url(#gUsers)"
                  />
                  <Area
                    type="monotone"
                    dataKey="Đăng nhập"
                    stroke="#b8923f"
                    strokeWidth={2.4}
                    fill="url(#gLogins)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Reveal>

          {/* Completion donut */}
          <Reveal delay={90} className="lg:col-span-4">
            <div className="flex h-full flex-col rounded-2xl border border-gold-400/10 bg-ink-850/70 p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-sm font-semibold text-cream">
                  <GraduationCap className="h-4 w-4 text-gold-400" /> Tỷ lệ hoàn thành
                </p>
              </div>
              <div className="flex flex-1 items-center justify-center py-2">
                <ProgressDonut
                  value={completionRate}
                  sublabel={`${overview?.completedCourses ?? 0} / ${overview?.enrollmentCount ?? 0} lượt`}
                />
              </div>
              <p className="text-center text-xs text-ash">
                Khóa học đã hoàn thành trên tổng lượt cấp
              </p>
            </div>
          </Reveal>

          {/* Bar chart — learning progress */}
          <Reveal className="lg:col-span-7">
            <div className="h-full rounded-2xl border border-gold-400/10 bg-ink-850/70 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-sm font-semibold text-cream">
                  <TrendingUp className="h-4 w-4 text-gold-400" /> Tiến độ học theo ngày
                </p>
                <span className="font-mono text-[10px] uppercase tracking-kicker text-ash">
                  {days} ngày
                </span>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={learnSeries} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                  <XAxis dataKey="date" stroke={CHART_AXIS} fontSize={11} tickLine={false} />
                  <YAxis stroke={CHART_AXIS} fontSize={11} allowDecimals={false} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ fill: "rgba(225,195,124,0.06)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: CHART_AXIS }} />
                  <Bar dataKey="Video" fill="#e1c37c" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Hoàn thành khóa" fill="#8a6d2c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Reveal>

          {/* Top courses */}
          <Reveal delay={90} className="lg:col-span-5">
            <div className="flex h-full flex-col rounded-2xl border border-gold-400/10 bg-ink-850/70 p-4 sm:p-5">
              <p className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-cream">
                <Award className="h-4 w-4 text-gold-400" /> Top khóa học
              </p>
              {topCourses.length === 0 ? (
                <p className="py-8 text-center text-sm text-ash">Chưa có dữ liệu</p>
              ) : (
                <div className="space-y-2.5">
                  {topCourses.slice(0, 5).map((tc, i) => (
                    <Link
                      key={tc.course.id}
                      to={`/admin/courses?search=${encodeURIComponent(tc.course.title)}`}
                      className="group flex items-center gap-3 rounded-xl border border-gold-400/[0.07] bg-ink-900/60 p-2.5 transition-colors hover:border-gold-400/30 hover:bg-ink-900"
                    >
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gold-400/15 font-mono text-xs font-bold text-gold-300">
                        {i + 1}
                      </div>
                      {tc.course.thumbnail && (
                        <img
                          src={tc.course.thumbnail}
                          alt={tc.course.title}
                          className="hidden h-9 w-14 flex-shrink-0 rounded-lg object-cover sm:block"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-cream">{tc.course.title}</p>
                        <p className="font-mono text-[11px] text-ash">
                          {tc.enrolledCount} học viên
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-gold-400/0 transition-colors group-hover:text-gold-300" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
