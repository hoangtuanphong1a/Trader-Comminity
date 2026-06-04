interface Props {
  value: number; // 0–100
  sublabel?: string;
}

const R = 50;
const CIRC = 2 * Math.PI * R; // ≈ 314

/** Champagne progress ring used on the admin dashboard (mockup donut, real data). */
export default function ProgressDonut({ value, sublabel }: Props) {
  const pct = Math.max(0, Math.min(100, value));
  const offset = CIRC - (pct / 100) * CIRC;

  return (
    <div className="relative mx-auto grid h-36 w-36 place-items-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="donutGold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#b8923f" />
            <stop offset="0.6" stopColor="#e1c37c" />
            <stop offset="1" stopColor="#f6eccf" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={R} fill="none" stroke="#e1c37c" strokeOpacity="0.1" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={R}
          fill="none"
          stroke="url(#donutGold)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-display text-3xl font-semibold tabular-nums text-cream">{pct}%</div>
        {sublabel && (
          <div className="mt-0.5 font-mono text-[9px] uppercase tracking-kicker text-ash">
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
}
