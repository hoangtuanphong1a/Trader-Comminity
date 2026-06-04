import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { User, Paginated } from "../../types";
import { toast } from "sonner";
import {
  Users,
  Plus,
  UserCheck,
  UserX,
  Trash2,
  Key,
  Download,
  Search,
} from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import PromptDialog from "../../components/common/PromptDialog";
import DataTable, { Column } from "../../components/admin/DataTable";
import Pagination from "../../components/admin/Pagination";
import { useDebounced } from "../../hooks/useDebounced";
import { getErrorMessage } from "../../utils/errorMessage";
import Select from "../../components/ui/Select";

const userFormSchema = z.object({
  fullName: z.string().trim().min(1, "Họ tên không được để trống").max(100),
  username: z
    .string()
    .trim()
    .min(3, "Username tối thiểu 3 ký tự")
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username chỉ gồm chữ, số, . _ -"),
  password: z
    .string()
    .min(8, "Mật khẩu tối thiểu 8 ký tự")
    .max(72)
    .regex(/[A-Za-z]/, "Phải có ít nhất 1 chữ cái")
    .regex(/\d/, "Phải có ít nhất 1 chữ số"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Email không hợp lệ").max(100).optional().or(z.literal("")),
  role: z.enum(["admin", "user"]),
});

type UserFormValues = z.infer<typeof userFormSchema>;

interface DialogState {
  type: "delete" | "reset" | "bulkDelete" | null;
  user?: User;
}

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search, 300);
  const [filterActive, setFilterActive] = useState<string>("all");
  const [data, setData] = useState<Paginated<User>>({
    items: [],
    pagination: { page: 1, pageSize, total: 0, totalPages: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<number | string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [dialog, setDialog] = useState<DialogState>({ type: null });

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      fullName: "",
      username: "",
      password: "",
      phone: "",
      email: "",
      role: "user",
    },
  });

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterActive]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (filterActive !== "all") params.set("isActive", filterActive);
    api
      .get<Paginated<User>>(`/admin/users?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setData(res.data);
      })
      .catch((err) => toast.error(getErrorMessage(err, "Không tải được danh sách")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, debouncedSearch, filterActive]);

  const refresh = () => setPage((p) => p);

  const handleCreate = async (values: UserFormValues) => {
    try {
      await api.post("/admin/users", values);
      toast.success("Tạo người dùng thành công");
      setShowForm(false);
      form.reset({
        fullName: "",
        username: "",
        password: "",
        phone: "",
        email: "",
        role: "user",
      });
      // reload first page
      if (page !== 1) setPage(1);
      else refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleActive = async (id: number) => {
    try {
      await api.put(`/admin/users/${id}/toggle-active`);
      toast.success("Đã cập nhật trạng thái");
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success("Đã xóa người dùng");
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleResetPassword = async (id: number, newPwd: string) => {
    try {
      await api.put(`/admin/users/${id}/password`, { password: newPwd });
      toast.success("Đã đặt lại mật khẩu");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleBulkToggle = async (active: boolean) => {
    if (selected.size === 0) return;
    try {
      const ids = Array.from(selected).map(Number);
      const res = await api.post("/admin/users/bulk/toggle", { ids, active });
      toast.success(`Đã ${active ? "mở khóa" : "khóa"} ${res.data.affected} tài khoản`);
      setSelected(new Set());
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    try {
      const ids = Array.from(selected).map(Number);
      const res = await api.post("/admin/users/bulk/delete", { ids });
      toast.success(`Đã xóa ${res.data.affected} tài khoản`);
      setSelected(new Set());
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const downloadCsv = async () => {
    try {
      const res = await api.get("/admin/users/export.csv", { responseType: "blob" });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `users-${Date.now()}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns: Column<User>[] = useMemo(
    () => [
      {
        key: "fullName",
        header: "Họ tên",
        render: (u) => (
          <div>
            <p className="text-cream">{u.fullName}</p>
            {u.email && <p className="text-xs text-ash">{u.email}</p>}
          </div>
        ),
      },
      {
        key: "username",
        header: "Username",
        render: (u) => <span className="font-mono text-sand">{u.username}</span>,
      },
      {
        key: "role",
        header: "Role",
        render: (u) => (
          <span
            className={`rounded-pill px-2.5 py-0.5 text-xs ${
              u.role === "admin"
                ? "border border-gold-400/30 bg-gold-400/10 text-gold-300"
                : "border border-gold-400/10 bg-ink-800 text-sand"
            }`}
          >
            {u.role}
          </span>
        ),
      },
      {
        key: "phone",
        header: "SĐT",
        render: (u) => <span className="text-sand">{u.phone || "-"}</span>,
      },
      {
        key: "status",
        header: "Trạng thái",
        render: (u) => (
          <span
            className={`rounded-pill px-2.5 py-0.5 text-xs ${
              u.isActive
                ? "border border-gold-400/30 bg-gold-400/10 text-gold-300"
                : "border border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {u.isActive ? "Hoạt động" : "Bị khóa"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Thao tác",
        className: "w-32",
        render: (u) => (
          <div className="flex gap-2">
            <button
              onClick={() => toggleActive(u.id)}
              className="text-ash transition-colors hover:text-cream"
              title={u.isActive ? "Khóa" : "Mở khóa"}
            >
              {u.isActive ? (
                <UserX className="h-4 w-4" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={() => setDialog({ type: "reset", user: u })}
              className="text-ash transition-colors hover:text-gold-300"
              title="Đổi mật khẩu"
            >
              <Key className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDialog({ type: "delete", user: u })}
              className="text-ash transition-colors hover:text-red-400"
              title="Xóa"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const allCurrentIds = data.items.map((u) => u.id);

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-gold-400" />
          <h1 className="font-display text-xl font-semibold tracking-tightest text-cream sm:text-2xl">
            Quản lý người dùng
          </h1>
          <span className="font-mono text-sm text-ash">({data.pagination.total})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadCsv}
            className="inline-flex items-center gap-1 rounded-pill border border-gold-400/15 bg-ink-800 px-3 py-2 text-sm text-cream transition-colors hover:border-gold-400/40"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Xuất CSV</span>
          </button>
          <button
            onClick={() => {
              setShowForm(true);
              form.reset({
                fullName: "",
                username: "",
                password: "",
                phone: "",
                email: "",
                role: "user",
              });
            }}
            className="btn-gold inline-flex items-center gap-1 px-4 py-2 text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo user</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
          <input
            type="text"
            placeholder="Tìm theo tên, username, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-pill border border-gold-400/15 bg-ink-800 py-2 pl-9 pr-3 text-sm text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
          />
        </div>
        <Select
          ariaLabel="Lọc trạng thái tài khoản"
          className="min-w-[150px] rounded-pill px-3 py-2 text-sm"
          value={filterActive}
          onChange={setFilterActive}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "true", label: "Đang hoạt động" },
            { value: "false", label: "Bị khóa" },
          ]}
        />
      </div>

      {/* Bulk toolbar */}
      {selected.size > 0 && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-gold-400/20 bg-gold-400/[0.06] p-3">
          <div className="text-sm text-sand">
            Đã chọn <strong className="text-gold-300">{selected.size}</strong> tài khoản
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkToggle(true)}
              className="rounded-pill border border-gold-400/15 bg-ink-800 px-3 py-1.5 text-sm text-cream transition-colors hover:border-gold-400/40"
            >
              Mở khóa
            </button>
            <button
              onClick={() => handleBulkToggle(false)}
              className="rounded-pill border border-gold-400/15 bg-ink-800 px-3 py-1.5 text-sm text-cream transition-colors hover:border-gold-400/40"
            >
              Khóa
            </button>
            <button
              onClick={() => setDialog({ type: "bulkDelete" })}
              className="rounded-pill border border-red-500/40 bg-red-900/40 px-3 py-1.5 text-sm text-red-200 transition-colors hover:bg-red-800/60"
            >
              Xóa
            </button>
            <button
              onClick={() => setSelected(new Set())}
              className="text-sm text-ash transition-colors hover:text-cream"
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <div className="mb-6 rounded-3xl border border-gold-400/12 bg-ink-900/70 p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-cream">
            Tạo người dùng mới
          </h2>
          <form
            onSubmit={form.handleSubmit(handleCreate)}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <Field label="Họ tên *" error={form.formState.errors.fullName?.message}>
              <input
                {...form.register("fullName")}
                className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-4 py-2 text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
              />
            </Field>
            <Field label="Username *" error={form.formState.errors.username?.message}>
              <input
                {...form.register("username")}
                className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-4 py-2 text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
              />
            </Field>
            <Field
              label="Mật khẩu (≥8, có chữ + số) *"
              error={form.formState.errors.password?.message}
            >
              <input
                type="password"
                {...form.register("password")}
                className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-4 py-2 text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
              />
            </Field>
            <Field label="Vai trò" error={form.formState.errors.role?.message}>
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <Select
                    ariaLabel="Vai trò"
                    className="w-full rounded-lg px-4 py-2"
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "user", label: "user" },
                      { value: "admin", label: "admin" },
                    ]}
                  />
                )}
              />
            </Field>
            <Field label="Số điện thoại" error={form.formState.errors.phone?.message}>
              <input
                {...form.register("phone")}
                className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-4 py-2 text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
              />
            </Field>
            <Field label="Email" error={form.formState.errors.email?.message}>
              <input
                type="email"
                {...form.register("email")}
                className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-4 py-2 text-cream placeholder-ash focus:border-gold-400 focus:outline-none"
              />
            </Field>
            <div className="flex gap-2 md:col-span-2">
              <button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="btn-gold px-6 py-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {form.formState.isSubmitting ? "Đang tạo..." : "Tạo"}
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
          <p className="mt-4 font-mono text-[11px] text-ash">
            Nội dung mang tính giáo dục, không phải lời khuyên đầu tư.
          </p>
        </div>
      )}

      <DataTable
        rows={data.items}
        columns={columns}
        rowKey={(u) => u.id}
        loading={loading}
        emptyMessage="Chưa có người dùng nào khớp bộ lọc"
        selectable
        selectableId={(u) => u.id}
        selectedIds={selected}
        onSelectChange={(id, sel) => {
          const next = new Set(selected);
          if (sel) next.add(id);
          else next.delete(id);
          setSelected(next);
        }}
        onSelectAll={(sel) => {
          if (sel) setSelected(new Set([...selected, ...allCurrentIds]));
          else {
            const next = new Set(selected);
            allCurrentIds.forEach((id) => next.delete(id));
            setSelected(next);
          }
        }}
      />

      <Pagination
        page={data.pagination.page}
        pageSize={data.pagination.pageSize}
        total={data.pagination.total}
        totalPages={data.pagination.totalPages}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={dialog.type === "delete"}
        title="Xóa người dùng?"
        description={`Tài khoản "${dialog.user?.username}" sẽ bị xóa mềm và mọi phiên đăng nhập sẽ bị thu hồi.`}
        variant="danger"
        confirmText="Xóa"
        onConfirm={() => dialog.user && handleDelete(dialog.user.id)}
        onClose={() => setDialog({ type: null })}
      />

      <ConfirmDialog
        isOpen={dialog.type === "bulkDelete"}
        title={`Xóa ${selected.size} tài khoản?`}
        description="Các tài khoản sẽ bị xóa mềm. Tài khoản admin hiện tại sẽ được bỏ qua."
        variant="danger"
        confirmText="Xóa"
        onConfirm={handleBulkDelete}
        onClose={() => setDialog({ type: null })}
      />

      <PromptDialog
        isOpen={dialog.type === "reset"}
        title="Đặt lại mật khẩu"
        description={`Mật khẩu mới cho "${dialog.user?.username}" (≥8, có chữ + số). Người dùng sẽ phải đổi mật khẩu khi đăng nhập lại.`}
        placeholder="Mật khẩu mới"
        inputType="password"
        confirmText="Đặt lại"
        onSubmit={(pwd) => dialog.user && handleResetPassword(dialog.user.id, pwd)}
        onClose={() => setDialog({ type: null })}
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
      <label className="mb-1 block text-xs font-medium text-sand">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
