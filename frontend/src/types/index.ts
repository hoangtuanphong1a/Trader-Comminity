export interface User {
  id: number;
  fullName: string;
  username: string;
  phone?: string;
  email?: string;
  avatarUrl?: string;
  role: "admin" | "user";
  isActive?: boolean;
  mustChangePassword?: boolean;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sortOrder?: number;
  _count?: { courses: number };
}

export interface Course {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  thumbnail?: string;
  isActive: boolean;
  categoryId?: number | null;
  category?: { id: number; name: string; slug: string } | null;
  _count?: { videos: number };
  videos?: Video[];
  progress?: { totalVideos: number; watchedCount: number; completionPercent: number } | null;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export type LessonContentType = "video" | "pdf" | "word" | "markdown" | "text";

export interface Video {
  id: number;
  courseId: number;
  title: string;
  description?: string;
  provider?: "url" | "youtube" | "vimeo" | "cloudflare";
  providerId?: string | null;
  contentType?: LessonContentType;
  videoUrl?: string | null;
  contentText?: string | null;
  durationSec?: number | null;
  sortOrder: number;
  isFreePreview?: boolean;
  course?: { id: number; title: string; slug?: string };
  playback?: { provider: string; playbackUrl: string; embeddable: boolean };
  progress?: {
    lastPosition: number;
    watched: boolean;
    watchSeconds: number;
    watchedAt?: string | null;
  } | null;
  nav?: {
    prev: LessonRef | null;
    next: LessonRef | null;
    index: number;
    total: number;
  };
}

export interface LessonRef {
  id: number;
  title: string;
  isFreePreview: boolean;
}

export interface MyCourseSummary {
  id: number;
  title: string;
  slug?: string | null;
  thumbnail?: string | null;
  description?: string | null;
  category?: { id: number; name: string; slug: string } | null;
  totalVideos: number;
  watchedCount: number;
  completionPercent: number;
  continueVideoId: number | null;
  certificate: { code: string; issuedAt: string } | null;
}

export interface Certificate {
  id: number;
  code: string;
  issuedAt: string;
  course: { id: number; title: string };
}

export interface TwoFactorSetup {
  qrDataUrl: string;
  otpauthUrl: string;
}

export interface CertificateVerification {
  valid: boolean;
  certificate?: {
    code: string;
    issuedAt: string;
    user: { id: number; fullName: string };
    course: { id: number; title: string };
  };
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export interface DashboardStats {
  userCount: number;
  courseCount: number;
  videoCount: number;
  activeCourses?: number;
  recentLogins?: number;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}

export interface PublicSettings {
  zalo_phone?: string;
  zalo_oa_url?: string;
  site_name?: string;
  site_tagline?: string;
  support_email?: string;
}
