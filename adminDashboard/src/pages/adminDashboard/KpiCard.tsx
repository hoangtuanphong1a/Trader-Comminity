import { Link } from "react-router-dom";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  label: string;
  value: number | string;
  sub?: string;
  /** When set, the whole tile becomes a link to this admin route. */
  to?: string;
}

/** Mockup-style KPI tile: gold icon chip, big figure, label + caption. Clickable when `to` is set. */
export default function KpiCard({ icon: Icon, label, value, sub, to }: Props) {
  const inner = (
    <>
      <div className="flex items-start justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-gold-400/15 bg-gold-400/[0.06] text-gold-300">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        {to && (
          <ArrowUpRight className="h-4 w-4 text-gold-400/0 transition-colors group-hover:text-gold-300" />
        )}
      </div>
      <div className="mt-3 font-display text-3xl font-semibold tabular-nums text-cream">
        {value}
      </div>
      <div className="mt-0.5 text-sm font-medium text-sand">{label}</div>
      {sub && <div className="mt-0.5 text-xs leading-snug text-ash">{sub}</div>}
    </>
  );

  const base =
    "group block rounded-2xl border border-gold-400/10 bg-ink-850/70 p-4 transition-all duration-500 hover:-translate-y-0.5 hover:border-gold-400/40 hover:shadow-lift";

  if (to) {
    return (
      <Link to={to} className={`${base} cursor-pointer focus:outline-none focus-visible:border-gold-400/60`}>
        {inner}
      </Link>
    );
  }
  return <div className={base}>{inner}</div>;
}
