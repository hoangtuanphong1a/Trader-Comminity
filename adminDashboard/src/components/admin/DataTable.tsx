import { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  className?: string;
  render: (row: T) => ReactNode;
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  selectable?: boolean;
  selectedIds?: Set<number | string>;
  onSelectChange?: (id: number | string, selected: boolean) => void;
  onSelectAll?: (selected: boolean) => void;
  selectableId?: (row: T) => number | string;
}

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  loading,
  emptyMessage = "Không có dữ liệu",
  selectable,
  selectedIds,
  onSelectChange,
  onSelectAll,
  selectableId,
}: Props<T>) {
  const allSelected =
    selectable && rows.length > 0 && rows.every((r) => selectedIds?.has(selectableId!(r)));

  return (
    <div className="overflow-x-auto rounded-3xl border border-gold-400/12 bg-ink-900/70">
      <table className="w-full min-w-[640px]">
        <thead>
          <tr className="border-b border-gold-400/15 bg-ink-900 text-left text-xs uppercase tracking-widest text-ash">
            {selectable && (
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={!!allSelected}
                  onChange={(e) => onSelectAll?.(e.target.checked)}
                  className="rounded border-gold-400/30 bg-ink-800 text-gold-400 accent-gold-400 focus:ring-gold-400"
                />
              </th>
            )}
            {columns.map((col) => (
              <th key={col.key} className={`px-4 py-3 font-medium ${col.className ?? ""}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="py-12 text-center text-sm text-ash"
              >
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-b-2 border-gold-400" />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="py-12 text-center text-sm text-ash"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = selectableId ? selectableId(row) : null;
              const selected = id != null && selectedIds?.has(id);
              return (
                <tr
                  key={rowKey(row)}
                  className={`border-b border-gold-400/10 text-sm text-sand transition-colors hover:bg-gold-400/5 ${
                    selected ? "bg-gold-400/10" : ""
                  }`}
                >
                  {selectable && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={!!selected}
                        onChange={(e) =>
                          id != null && onSelectChange?.(id, e.target.checked)
                        }
                        className="rounded border-gold-400/30 bg-ink-800 text-gold-400 accent-gold-400 focus:ring-gold-400"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 text-cream ${col.className ?? ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
