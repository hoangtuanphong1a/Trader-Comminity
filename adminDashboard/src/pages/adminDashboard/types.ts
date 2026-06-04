export interface Overview {
  userCount: number;
  activeUserCount: number;
  courseCount: number;
  activeCourseCount: number;
  videoCount: number;
  enrollmentCount: number;
  recentLogins24h: number;
  completedCourses: number;
}

export interface SeriesPoint {
  date: string;
  count: number;
}

export interface Timeseries {
  days: number;
  newUsers: SeriesPoint[];
  videoWatches: SeriesPoint[];
  courseCompletions: SeriesPoint[];
  logins: SeriesPoint[];
}

export interface TopCourse {
  course: { id: number; title: string; thumbnail?: string | null };
  enrolledCount: number;
}
