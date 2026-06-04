import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
}: Props) {
  if (total === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="mt-4 flex items-center justify-between text-sm text-sand">
      <div>
        Hiển thị{" "}
        <span className="font-mono text-cream">
          {start}-{end}
        </span>{" "}
        trong <span className="font-mono text-cream">{total}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Trang trước"
          className="rounded-pill border border-gold-400/15 p-1.5 text-sand transition-all hover:border-gold-400/40 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/15 disabled:hover:text-sand"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-[3rem] rounded-pill bg-gold-grad px-3 py-1.5 text-center font-mono font-semibold text-cocoa">
          {page} / {totalPages}
        </span>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Trang sau"
          className="rounded-pill border border-gold-400/15 p-1.5 text-sand transition-all hover:border-gold-400/40 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gold-400/15 disabled:hover:text-sand"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
