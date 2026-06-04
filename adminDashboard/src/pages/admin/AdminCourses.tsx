import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../services/api";
import { Course, Video, Paginated, Category } from "../../types";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BookOpen,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ChevronUp,
  Video as VideoIcon,
  Edit2,
  Search,
} from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import ThumbnailUploader from "../../components/admin/ThumbnailUploader";
import VideoUploader from "../../components/admin/VideoUploader";
import DocumentUploader from "../../components/admin/DocumentUploader";
import SortableVideoList from "../../components/admin/SortableVideoList";
import Pagination from "../../components/admin/Pagination";
import { useDebounced } from "../../hooks/useDebounced";
import { getErrorMessage } from "../../utils/errorMessage";
import Select from "../../components/ui/Select";

const courseSchema = z.object({
  title: z.string().trim().min(1, "Tên khóa học không được để trống").max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  thumbnail: z.string().trim().max(500).optional().or(z.literal("")),
  categoryId: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

const lessonTypes = [
  { value: "video", label: "Video" },
  { value: "pdf", label: "PDF" },
  { value: "word", label: "Word" },
  { value: "markdown", label: "Markdown" },
  { value: "text", label: "Văn bản" },
] as const;

const videoSchema = z
  .object({
    title: z.string().trim().min(1, "Tên bài học bắt buộc").max(200),
    contentType: z.enum(["video", "pdf", "word", "markdown", "text"]),
    videoUrl: z.string().trim().max(500).optional().or(z.literal("")),
    contentText: z.string().max(100000).optional().or(z.literal("")),
    description: z.string().trim().max(5000).optional().or(z.literal("")),
    isFreePreview: z.boolean().optional(),
  })
  .superRefine((val, ctx) => {
    if (["video", "pdf", "word"].includes(val.contentType)) {
      if (!val.videoUrl || !val.videoUrl.trim()) {
        ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Cần URL hoặc tệp tải lên" });
      }
    } else if (!val.contentText || !val.contentText.trim()) {
      ctx.addIssue({ code: "custom", path: ["contentText"], message: "Cần nhập nội dung văn bản" });
    }
  });

type VideoFormValues = z.infer<typeof videoSchema>;

type PendingDelete =
  | { type: "course"; id: number; title: string }
  | { type: "video"; id: number; title: string }
  | null;

export default function AdminCourses() {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  // Pre-fill from ?search= so deep-links (e.g. "Top khóa học" on the dashboard) land filtered.
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const debouncedSearch = useDebounced(search, 300);
  const [data, setData] = useState<Paginated<Course>>({
    items: [],
    pagination: { page: 1, pageSize, total: 0, totalPages: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const courseForm = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: { title: "", description: "", thumbnail: "", categoryId: "" },
  });

  const videoForm = useForm<VideoFormValues>({
    resolver: zodResolver(videoSchema),
    defaultValues: {
      title: "",
      contentType: "video",
      videoUrl: "",
      contentText: "",
      description: "",
      isFreePreview: false,
    },
  });

  useEffect(() => {
    api
      .get<Category[]>("/admin/categories")
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  const reload = useMemo(
    () => () => {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      api
        .get<Paginated<Course>>(`/admin/courses?${params.toString()}`)
        .then((res) => setData(res.data))
        .catch((err) => toast.error(getErrorMessage(err)))
        .finally(() => setLoading(false));
    },
    [page, pageSize, debouncedSearch],
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(reload, [reload]);

  const loadVideos = async (courseId: number) => {
    try {
      const res = await api.get<Video[]>(`/admin/courses/${courseId}/videos`);
      setVideos(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleCourse = (id: number) => {
    if (expandedCourse === id) {
      setExpandedCourse(null);
    } else {
      setExpandedCourse(id);
      loadVideos(id);
    }
  };

  const handleSubmit = async (values: CourseFormValues) => {
    try {
      const payload = {
        title: values.title,
        description: values.description || undefined,
        thumbnail: values.thumbnail || undefined,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
      };
      if (editingId) {
        await api.put(`/admin/courses/${editingId}`, payload);
        toast.success("Đã cập nhật khóa học");
      } else {
        await api.post("/admin/courses", payload);
        toast.success("Đã thêm khóa học");
      }
      setShowForm(false);
      setEditingId(null);
      courseForm.reset({ title: "", description: "", thumbnail: "", categoryId: "" });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const startEdit = (course: Course) => {
    setEditingId(course.id);
    setShowForm(true);
    courseForm.reset({
      title: course.title,
      description: course.description ?? "",
      thumbnail: course.thumbnail ?? "",
      categoryId: course.categoryId ? String(course.categoryId) : "",
    });
  };

  const toggleActive = async (id: number) => {
    try {
      await api.put(`/admin/courses/${id}/toggle-active`);
      toast.success("Đã cập nhật trạng thái");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCourse = async (id: number) => {
    try {
      await api.delete(`/admin/courses/${id}`);
      toast.success("Đã xóa khóa học");
      if (expandedCourse === id) setExpandedCourse(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddVideo = async (courseId: number, values: VideoFormValues) => {
    try {
      await api.post(`/admin/courses/${courseId}/videos`, values);
      videoForm.reset({
        title: "",
        contentType: "video",
        videoUrl: "",
        contentText: "",
        description: "",
        isFreePreview: false,
      });
      toast.success("Đã thêm bài học");
      loadVideos(courseId);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const togglePreview = async (videoId: number, isFreePreview: boolean) => {
    try {
      await api.put(`/admin/videos/${videoId}`, { isFreePreview });
      toast.success(isFreePreview ? "Đã bật xem thử" : "Đã tắt xem thử");
      if (expandedCourse) loadVideos(expandedCourse);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteVideo = async (videoId: number) => {
    try {
      await api.delete(`/admin/videos/${videoId}`);
      toast.success("Đã xóa bài học");
      if (expandedCourse) loadVideos(expandedCourse);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReorder = async (newOrder: { id: number; sortOrder: number }[]) => {
    try {
      await api.put("/admin/videos/reorder", { videos: newOrder });
      toast.success("Đã lưu thứ tự");
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (expandedCourse) loadVideos(expandedCourse);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-gold-400" />
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tightest text-cream">
            Quản lý khóa học
          </h1>
          <span className="font-mono text-sm text-ash">({data.pagination.total})</span>
        </div>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            courseForm.reset({ title: "", description: "", thumbnail: "" });
          }}
          className="btn-gold inline-flex items-center gap-1 px-4 py-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm khóa học</span>
        </button>
      </div>

      <div className="relative max-w-sm mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ash" />
        <input
          type="text"
          placeholder="Tìm khóa học..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-ink-800 border border-gold-400/15 rounded-pill text-cream placeholder-ash text-sm focus:outline-none focus:border-gold-400 transition-colors"
        />
      </div>

      {showForm && (
        <div className="bg-ink-900/70 rounded-3xl p-6 border border-gold-400/12 mb-6">
          <h2 className="font-display text-lg font-semibold text-cream mb-4">
            {editingId ? "Sửa khóa học" : "Thêm khóa học mới"}
          </h2>
          <form onSubmit={courseForm.handleSubmit(handleSubmit)} className="space-y-4">
            <Field label="Tên khóa học *" error={courseForm.formState.errors.title?.message}>
              <input
                {...courseForm.register("title")}
                className="w-full bg-ink-800 border border-gold-400/15 rounded-xl px-4 py-2 text-cream placeholder-ash focus:outline-none focus:border-gold-400 transition-colors"
              />
            </Field>
            <Field label="Mô tả" error={courseForm.formState.errors.description?.message}>
              <textarea
                {...courseForm.register("description")}
                rows={3}
                className="w-full bg-ink-800 border border-gold-400/15 rounded-xl px-4 py-2 text-cream placeholder-ash focus:outline-none focus:border-gold-400 transition-colors"
              />
            </Field>
            <Field label="Category" error={courseForm.formState.errors.categoryId?.message}>
              <Controller
                control={courseForm.control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    ariaLabel="Danh mục"
                    placeholder="— Chưa phân loại —"
                    className="w-full rounded-xl px-4 py-2"
                    value={String(field.value ?? "")}
                    onChange={field.onChange}
                    options={[
                      { value: "", label: "— Chưa phân loại —" },
                      ...categories.map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      })),
                    ]}
                  />
                )}
              />
            </Field>
            <ThumbnailUploader
              value={courseForm.watch("thumbnail") || ""}
              onChange={(v) =>
                courseForm.setValue("thumbnail", v, { shouldValidate: true })
              }
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={courseForm.formState.isSubmitting}
                className="btn-gold px-6 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {courseForm.formState.isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Cập nhật"
                    : "Thêm"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-outline px-6 py-2"
              >
                Hủy
              </button>
            </div>
          </form>
          <p className="mt-4 text-xs text-ash">
            Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-gold-400/20 border-t-gold-400" />
        </div>
      ) : data.items.length === 0 ? (
        <p className="py-12 text-center text-ash text-sm">
          Chưa có khóa học nào khớp bộ lọc
        </p>
      ) : (
        <div className="space-y-4">
          {data.items.map((course) => (
            <div
              key={course.id}
              className="bg-ink-900/70 rounded-3xl border border-gold-400/12 overflow-hidden transition-all duration-500 hover:border-gold-400/40 hover:shadow-lift"
            >
              <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <button
                    onClick={() => toggleCourse(course.id)}
                    className="text-sand hover:text-cream flex-shrink-0 transition-colors"
                    aria-label={expandedCourse === course.id ? "Thu gọn" : "Mở rộng"}
                  >
                    {expandedCourse === course.id ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </button>
                  {course.thumbnail && (
                    <img
                      src={course.thumbnail}
                      alt=""
                      className="w-16 h-10 object-cover rounded-lg border border-gold-400/10 hidden sm:block"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-cream font-medium truncate">{course.title}</h3>
                    <p className="text-ash text-sm">
                      {course._count?.videos ?? 0} bài học
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-pill font-mono text-xs ${
                      course.isActive
                        ? "bg-gold-400/10 text-gold-300 border border-gold-400/20"
                        : "bg-red-500/10 text-red-300 border border-red-500/20"
                    }`}
                  >
                    {course.isActive ? "Hiển thị" : "Ẩn"}
                  </span>
                  <button
                    onClick={() => startEdit(course)}
                    className="text-sand hover:text-gold-300 transition-colors"
                    title="Sửa"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleActive(course.id)}
                    className="text-sand hover:text-cream transition-colors"
                    title={course.isActive ? "Ẩn" : "Hiện"}
                  >
                    {course.isActive ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      setPendingDelete({
                        type: "course",
                        id: course.id,
                        title: course.title,
                      })
                    }
                    className="text-sand hover:text-red-400 transition-colors"
                    title="Xóa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {expandedCourse === course.id && (
                <div className="border-t border-gold-400/10 p-4">
                  <h4 className="text-sm font-medium text-sand mb-3 flex items-center gap-2">
                    <VideoIcon className="w-4 h-4 text-gold-400" />
                    Bài học (kéo thả để sắp xếp)
                  </h4>
                  <SortableVideoList
                    videos={videos}
                    onReorder={handleReorder}
                    onDelete={(id, title) =>
                      setPendingDelete({ type: "video", id, title })
                    }
                    onTogglePreview={togglePreview}
                  />

                  <form
                    onSubmit={videoForm.handleSubmit((values) =>
                      handleAddVideo(course.id, values),
                    )}
                    className="mt-4 space-y-2"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="flex-1">
                        <input
                          placeholder="Tên bài học *"
                          {...videoForm.register("title")}
                          className="w-full bg-ink-800 border border-gold-400/15 rounded-xl px-3 py-2 text-cream placeholder-ash text-sm focus:outline-none focus:border-gold-400 transition-colors"
                        />
                        {videoForm.formState.errors.title && (
                          <p className="text-red-400 text-xs mt-1">
                            {videoForm.formState.errors.title.message}
                          </p>
                        )}
                      </div>
                      <Controller
                        control={videoForm.control}
                        name="contentType"
                        render={({ field }) => (
                          <Select
                            ariaLabel="Loại nội dung"
                            className="min-w-[140px] rounded-xl px-3 py-2 text-sm"
                            value={field.value}
                            onChange={field.onChange}
                            options={lessonTypes.map((t) => ({
                              value: t.value,
                              label: t.label,
                            }))}
                          />
                        )}
                      />
                      <button
                        type="submit"
                        disabled={videoForm.formState.isSubmitting}
                        className="btn-gold px-4 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Thêm
                      </button>
                    </div>

                    {/* Content input — varies by lesson type */}
                    {["video", "pdf", "word"].includes(videoForm.watch("contentType")) ? (
                      <div className="space-y-2">
                        <input
                          placeholder={
                            videoForm.watch("contentType") === "video"
                              ? "Dán URL (YouTube / Vimeo / HLS) hoặc upload file bên dưới *"
                              : "Dán URL tài liệu hoặc upload file bên dưới *"
                          }
                          {...videoForm.register("videoUrl")}
                          className="w-full bg-ink-800 border border-gold-400/15 rounded-xl px-3 py-2 text-cream placeholder-ash text-sm focus:outline-none focus:border-gold-400 transition-colors"
                        />
                        {videoForm.formState.errors.videoUrl && (
                          <p className="text-red-400 text-xs">
                            {videoForm.formState.errors.videoUrl.message}
                          </p>
                        )}
                        {videoForm.watch("contentType") === "video" ? (
                          <VideoUploader
                            value={videoForm.watch("videoUrl")}
                            onChange={(v) => videoForm.setValue("videoUrl", v, { shouldValidate: true })}
                          />
                        ) : (
                          <DocumentUploader
                            value={videoForm.watch("videoUrl")}
                            onChange={(v) => videoForm.setValue("videoUrl", v, { shouldValidate: true })}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <textarea
                          placeholder={
                            videoForm.watch("contentType") === "markdown"
                              ? "Nội dung Markdown… (hỗ trợ # tiêu đề, **đậm**, - danh sách, bảng…)"
                              : "Nội dung văn bản thuần…"
                          }
                          rows={6}
                          {...videoForm.register("contentText")}
                          className="w-full rounded-xl border border-gold-400/15 bg-ink-800 px-3 py-2 font-mono text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
                        />
                        {videoForm.formState.errors.contentText && (
                          <p className="text-red-400 text-xs">
                            {videoForm.formState.errors.contentText.message}
                          </p>
                        )}
                      </div>
                    )}
                    <label className="inline-flex items-center gap-2 text-xs text-sand cursor-pointer">
                      <input
                        type="checkbox"
                        {...videoForm.register("isFreePreview")}
                        className="rounded border-gold-400/30 bg-ink-800 text-gold-400 focus:ring-gold-400/40"
                      />
                      Cho phép xem thử miễn phí (không cần đăng nhập)
                    </label>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={data.pagination.page}
        pageSize={data.pagination.pageSize}
        total={data.pagination.total}
        totalPages={data.pagination.totalPages}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title={pendingDelete?.type === "course" ? "Xóa khóa học?" : "Xóa bài học?"}
        description={pendingDelete ? `"${pendingDelete.title}" sẽ bị xóa mềm.` : ""}
        variant="danger"
        confirmText="Xóa"
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.type === "course") handleDeleteCourse(pendingDelete.id);
          else handleDeleteVideo(pendingDelete.id);
        }}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-sand mb-1">{label}</label>
      {children}
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
