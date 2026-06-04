import { useEffect, useState } from "react";
import api from "../../services/api";
import { Category } from "../../types";
import { toast } from "sonner";
import { Tag, Plus, Trash2, Edit2 } from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { getErrorMessage } from "../../utils/errorMessage";

export default function AdminCategories() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", sortOrder: 0 });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  const load = () => {
    setLoading(true);
    api
      .get<Category[]>("/admin/categories")
      .then((res) => setItems(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await api.put(`/admin/categories/${editingId}`, form);
        toast.success("Đã cập nhật category");
      } else {
        await api.post("/admin/categories", form);
        toast.success("Đã thêm category");
      }
      setForm({ name: "", sortOrder: 0 });
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setForm({ name: cat.name, sortOrder: cat.sortOrder ?? 0 });
  };

  const remove = async (id: number) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.success("Đã xóa");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-400/20 bg-gold-400/[0.06] text-gold-300">
          <Tag className="h-5 w-5" />
        </span>
        <h1 className="font-display text-xl font-semibold tracking-tightest text-cream sm:text-2xl">
          Categories
        </h1>
        <span className="font-mono text-sm text-ash">({items.length})</span>
      </div>

      <form
        onSubmit={submit}
        className="mb-6 flex flex-col gap-2 rounded-2xl border border-gold-400/12 bg-ink-900/70 p-4 sm:flex-row"
      >
        <input
          placeholder="Tên category (vd: Forex cơ bản)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="flex-1 rounded-lg border border-gold-400/15 bg-ink-800 px-3 py-2 text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none"
          required
        />
        <input
          type="number"
          placeholder="Thứ tự"
          value={form.sortOrder}
          onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
          className="w-full rounded-lg border border-gold-400/15 bg-ink-800 px-3 py-2 text-sm text-cream placeholder-ash transition-colors focus:border-gold-400 focus:outline-none sm:w-28"
        />
        <button
          type="submit"
          className="btn-gold inline-flex items-center justify-center gap-1 px-4 py-2 text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>{editingId ? "Cập nhật" : "Thêm"}</span>
        </button>
        {editingId && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ name: "", sortOrder: 0 });
            }}
            className="px-4 py-2 text-sm text-sand transition-colors hover:text-cream"
          >
            Hủy
          </button>
        )}
      </form>

      <div className="overflow-hidden rounded-2xl border border-gold-400/12 bg-ink-900/70">
        {loading ? (
          <div className="py-8 text-center">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-b-2 border-gold-400" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-ash">Chưa có category</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gold-400/10 text-left text-xs uppercase tracking-widest text-ash">
                <th className="px-4 py-3">Thứ tự</th>
                <th className="px-4 py-3">Tên</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Khóa học</th>
                <th className="w-24 px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((cat) => (
                <tr
                  key={cat.id}
                  className="border-b border-gold-400/[0.07] text-sm transition-colors hover:bg-gold-400/[0.04]"
                >
                  <td className="px-4 py-3 font-mono text-sand">{cat.sortOrder ?? 0}</td>
                  <td className="px-4 py-3 text-cream">{cat.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ash">{cat.slug}</td>
                  <td className="px-4 py-3 text-sand">{cat._count?.courses ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(cat)}
                        className="text-sand transition-colors hover:text-gold-300"
                        title="Sửa"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setPendingDelete(cat)}
                        className="text-sand transition-colors hover:text-red-400"
                        title="Xóa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title="Xóa category?"
        description={
          pendingDelete
            ? `"${pendingDelete.name}" sẽ bị xóa. Các khóa học thuộc category này sẽ thành "chưa phân loại".`
            : ""
        }
        variant="danger"
        confirmText="Xóa"
        onConfirm={() => pendingDelete && remove(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
