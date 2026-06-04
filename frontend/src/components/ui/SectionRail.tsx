import { useEffect, useState } from "react";

export interface RailSection {
  id: string;
  no: string;
  label: string;
}

/**
 * Fixed vertical "table of contents" rail for the editorial landing surface.
 * Tracks the section currently in view (IntersectionObserver) and lets the
 * visitor jump between sections. Desktop-only (xl+) — a deliberately editorial
 * touch that replaces the conventional centered section rhythm.
 */
export default function SectionRail({ sections }: { sections: RailSection[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const go = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <nav
      aria-label="Mục lục trang"
      className="fixed right-7 top-1/2 z-40 hidden -translate-y-1/2 xl:block"
    >
      <ul className="flex flex-col gap-6">
        {sections.map((s) => {
          const on = active === s.id;
          return (
            <li key={s.id}>
              <button
                onClick={() => go(s.id)}
                aria-current={on ? "true" : undefined}
                className="group flex items-center gap-3"
              >
                <span
                  className={`font-mono text-[11px] tabular-nums transition-colors duration-300 ${
                    on ? "text-gold-300" : "text-ash group-hover:text-sand"
                  }`}
                >
                  {s.no}
                </span>
                <span
                  className={`h-px bg-gold-400 transition-all duration-500 ${
                    on ? "w-10 opacity-100" : "w-5 opacity-30 group-hover:opacity-60"
                  }`}
                />
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.22em] transition-all duration-300 ${
                    on
                      ? "translate-x-0 text-cream opacity-100"
                      : "pointer-events-none -translate-x-2 text-ash opacity-0"
                  }`}
                >
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
