import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { Paginated, User, Course } from "../../types";
import { toast } from "sonner";
import { Award, Plus, Trash2, Search } from "lucide-react";
import DataTable, { Column } from "../../components/admin/DataTable";
import Pagination from "../../components/admin/Pagination";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { useDebounced } from "../../hooks/useDebounced";
import { getErrorMessage } from "../../utils/errorMessage";
import Select from "../../components/ui/Select";

interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  grantedAt: string;
  expiresAt: string | null;
  user: { id: number; fullName: string; username: string; email?: string | null };
  course: { id: number; title: string; slug?: string | null };
}

export default function AdminEnrollments() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search, 300);
  const [data, setData] = useState<Paginated<Enrollment>>({
    items: [],
    pagination: { page: 1, pageSize, total: 0, totalPages: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [form, setForm] = useState({ userId: "", courseId: "", expiresAt: "" });
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Enrollment | null>(null);

  const reload = () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    api
      .get<Paginated<Enrollment>>(`/admin/enrollments?${params.toString()}`)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => setPage(1), [debouncedSearch]);
  useEffect(reload, [page, pageSize, debouncedSearch]);

  const openForm = async () => {
    setShowForm(true);
    try {
      const [u, c] = await Promise.all([
        api.get<Paginated<User>>("/admin/users?pageSize=100"),
        api.get<Paginated<Course>>("/admin/courses?pageSize=100"),
      ]);
      setUsers(u.data.items);
      setCourses(c.data.items);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.userId || !form.courseId) {
      toast.error("Vui lòng chọn user và khóa học");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/admin/enrollments", {
        userId: Number(form.userId),
        courseId: Number(form.courseId),
        expiresAt: form.expiresAt || null,
      });
      toast.success("Đã cấp khóa học cho người dùng");
      setShowForm(false);
      setForm({ userId: "", courseId: "", expiresAt: "" });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: number) => {
    try {
      await api.delete(`/admin/enrollments/${id}`);
      toast.success("Đã thu hồi quyền truy cập");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns: Column<Enrollment>[] = useMemo(
    () => [
      {
        key: "user",
        header: "Người dùng",
        render: (e) => (
          <div>
            <p className="text-cream">{e.user.fullName}</p>
            <p className="font-mono text-xs text-ash">@{e.user.username}</p>
          </div>
        ),
      },
      {
        key: "course",
        header: "Khóa học",
        render: (e) => <span className="text-sand">{e.course.title}</span>,
      },
      {
        key: "grantedAt",
        header: "Cấp lúc",
        render: (e) => (
          <span className="font-mono text-xs text-ash">
            {new Date(e.grantedAt).toLocaleString("vi-VN")}
          </span>
        ),
      },
      {
        key: "expiresAt",
        header: "Hết hạn",
        render: (e) => {
          if (!e.expiresAt) return <span className="font-mono text-xs text-ash">Không hết hạn</span>;
          const expired = new Date(e.expiresAt) < new Date();
          return (
            <span
              className={`font-mono text-xs ${
                expired ? "text-red-400" : "text-sand"
              }`}
            >
              {new Date(e.expiresAt).toLocaleDateString("vi-VN")}
              {expired && " (đã hết hạn)"}
            </span>
          );
        },
      },
      {
        key: "actions",
        header: "",
        className: "w-16",
        render: (e) => (
          <button
            onClick={() => setPendingDelete(e)}
            className="text-ash transition-colors hover:text-red-400"
            title="Thu hồi"
            aria-label="Thu hồi"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ),
      },
    ],
    [],
  );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Award className="h-6 w-6 text-gold-400" />
          <h1 className="font-display text-xl font-semibold tracking-tightest text-cream sm:text-2xl">
            Phân quyền khóa học
          </h1>
          <span className="font-mono text-sm text-ash">({data.pagination.total})</span>
        </div>
        <button onClick={openForm} className="btn-gold inline-flex items-center gap-1 text-sm">
          <Plus className="h-4 w-4" />
          <span>Cấp khóa học</span>
        </button>
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
        <input
          type="text"
          placeholder="Tìm theo user / khóa học..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-pill border border-gold-400/15 bg-ink-800 py-2 pl-9 pr-3 text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
        />
      </div>

      {showForm && (
        <div className="mb-6 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-cream">
            Cấp quyền truy cập khóa học
          </h2>
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sand">User</label>
              <Select
                ariaLabel="Chọn user"
                placeholder="-- Chọn user --"
                className="w-full rounded-xl px-3 py-2"
                value={form.userId}
                onChange={(v) => setForm({ ...form, userId: v })}
                options={users.map((u) => ({
                  value: String(u.id),
                  label: `${u.fullName} (@${u.username})`,
                }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sand">Khóa học</label>
              <Select
                ariaLabel="Chọn khóa học"
                placeholder="-- Chọn khóa học --"
                className="w-full rounded-xl px-3 py-2"
                value={form.courseId}
                onChange={(v) => setForm({ ...form, courseId: v })}
                options={courses.map((c) => ({
                  value: String(c.id),
                  label: c.title,
                }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sand">
                Ngày hết hạn (tùy chọn)
              </label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full rounded-xl border border-gold-400/15 bg-ink-800 px-3 py-2 text-cream transition-colors focus:border-gold-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2 md:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold px-6 py-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Đang cấp..." : "Cấp quyền"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-outline px-6 py-2"
              >
                Hủy
              </button>
            </div>
            <p className="font-mono text-xs text-ash md:col-span-3">
              Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
            </p>
          </form>
        </div>
      )}

      <DataTable
        rows={data.items}
        columns={columns}
        rowKey={(e) => e.id}
        loading={loading}
        emptyMessage="Chưa có enrollment nào"
      />

      <Pagination
        page={data.pagination.page}
        pageSize={data.pagination.pageSize}
        total={data.pagination.total}
        totalPages={data.pagination.totalPages}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title="Thu hồi quyền truy cập?"
        description={
          pendingDelete
            ? `${pendingDelete.user.fullName} sẽ mất quyền truy cập "${pendingDelete.course.title}".`
            : ""
        }
        variant="danger"
        confirmText="Thu hồi"
        onConfirm={() => pendingDelete && handleRevoke(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
