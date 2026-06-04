type LogoSize = "sm" | "md" | "lg" | "xl";

const TEXT: Record<LogoSize, string> = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
  xl: "text-4xl",
};

const LINE: Record<LogoSize, string> = {
  sm: "mt-0.5 h-1.5",
  md: "mt-1 h-2",
  lg: "mt-1.5 h-2.5",
  xl: "mt-2 h-3.5",
};

/**
 * Artistic "Trader community" wordmark — the brand logo.
 *
 * Weight + case contrast (extrabold cream "Trader" against a light, lowercase
 * champagne "community") closed by an ascending price line that rises
 * left→right beneath the type — a growth motif true to the trading context.
 * The line uses a non-scaling stroke so it stays crisp at every size. Pure
 * type + vector; no boxed monogram. Wrap in a <Link> at the call site.
 */
export default function Logo({
  size = "md",
  className = "",
}: {
  size?: LogoSize;
  className?: string;
}) {
  return (
    <span
      className={`group/logo relative inline-flex w-fit select-none flex-col ${className}`}
    >
      <span
        className={`inline-flex items-baseline font-display leading-none tracking-tightest ${TEXT[size]}`}
      >
        <span className="font-extrabold text-cream transition-colors duration-300 group-hover/logo:text-gold-200">
          Trader
        </span>
        <span className="font-normal text-gold-gradient">community</span>
      </span>

      {/* Ascending price line */}
      <svg
        className={`w-full text-gold-400 transition-opacity duration-300 ${LINE[size]} opacity-90 group-hover/logo:opacity-100`}
        viewBox="0 0 120 16"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="tcLogoLine" x1="0" y1="16" x2="120" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8a6d2c" />
            <stop offset="0.55" stopColor="#e1c37c" />
            <stop offset="1" stopColor="#f6eccf" />
          </linearGradient>
        </defs>
        <polyline
          points="0,13 16,10 30,12 46,6 62,8 78,4 96,5 115,1"
          stroke="url(#tcLogoLine)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx="115" cy="1" r="2.4" fill="#f6eccf" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/**
 * Compact brand mark for tight spots (collapsed sidebars, avatars) where the
 * full wordmark won't fit. An ascending trend arrow on champagne gold —
 * a growth motif that replaces the old "TC" monogram. Pass shape/size via
 * `className` (e.g. "h-10 w-10 rounded-xl" or "h-11 w-11 rounded-full").
 */
export function LogoMark({
  className = "h-10 w-10 rounded-xl",
}: {
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center bg-gold-grad text-cocoa shadow-gold-sm ${className}`}
      aria-label="Trader Community"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[56%] w-[56%]" aria-hidden>
        <path
          d="M3 17 L9 11 L13 14.5 L21 6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 6 H21 V11.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
