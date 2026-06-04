import prisma from "../utils/prisma";

interface Bucket {
  date: string;
  count: number;
}

function fillBuckets(days: number): Bucket[] {
  const out: Bucket[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86_400_000);
    out.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  return out;
}

function toDateKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function aggregateByDay<T extends { createdAt: Date }>(
  rows: T[],
  days: number,
): Promise<Bucket[]> {
  const buckets = fillBuckets(days);
  const idx = new Map(buckets.map((b, i) => [b.date, i] as const));
  for (const row of rows) {
    const key = toDateKey(row.createdAt);
    const i = idx.get(key);
    if (i !== undefined) buckets[i].count += 1;
  }
  return buckets;
}

export async function getOverview() {
  const [
    userCount,
    activeUserCount,
    courseCount,
    activeCourseCount,
    videoCount,
    enrollmentCount,
    recentLogins24h,
    completedCourses,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null, role: "user" } }),
    prisma.user.count({ where: { deletedAt: null, role: "user", isActive: true } }),
    prisma.course.count({ where: { deletedAt: null } }),
    prisma.course.count({ where: { deletedAt: null, isActive: true } }),
    prisma.video.count({ where: { deletedAt: null } }),
    prisma.enrollment.count(),
    prisma.loginAttempt.count({
      where: { success: true, createdAt: { gte: new Date(Date.now() - 86_400_000) } },
    }),
    prisma.userCourse.count({ where: { completed: true } }),
  ]);
  return {
    userCount,
    activeUserCount,
    courseCount,
    activeCourseCount,
    videoCount,
    enrollmentCount,
    recentLogins24h,
    completedCourses,
  };
}

export async function getTimeseries(days: number) {
  const since = new Date(Date.now() - days * 86_400_000);

  const [users, completedVideos, completedCourses, logins] = await Promise.all([
    prisma.user.findMany({
      where: { deletedAt: null, role: "user", createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    prisma.userVideo.findMany({
      where: { watched: true, watchedAt: { gte: since } },
      select: { watchedAt: true },
    }),
    prisma.userCourse.findMany({
      where: { completed: true, completedAt: { gte: since } },
      select: { completedAt: true },
    }),
    prisma.loginAttempt.findMany({
      where: { success: true, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const [newUsers, videoWatches, courseCompletions, loginSeries] = await Promise.all([
    aggregateByDay(users, days),
    aggregateByDay(
      completedVideos
        .filter((v) => v.watchedAt)
        .map((v) => ({ createdAt: v.watchedAt as Date })),
      days,
    ),
    aggregateByDay(
      completedCourses
        .filter((c) => c.completedAt)
        .map((c) => ({ createdAt: c.completedAt as Date })),
      days,
    ),
    aggregateByDay(logins, days),
  ]);

  return { newUsers, videoWatches, courseCompletions, logins: loginSeries };
}

export async function getTopCourses(limit = 5) {
  const rows = await prisma.userCourse.groupBy({
    by: ["courseId"],
    _count: { _all: true },
    orderBy: { _count: { courseId: "desc" } },
    take: limit,
  });
  const courses = await prisma.course.findMany({
    where: { id: { in: rows.map((r) => r.courseId) } },
    select: { id: true, title: true, thumbnail: true },
  });
  const map = new Map(courses.map((c) => [c.id, c]));
  return rows
    .map((r) => ({
      course: map.get(r.courseId),
      enrolledCount: r._count._all,
    }))
    .filter((r) => r.course);
}
