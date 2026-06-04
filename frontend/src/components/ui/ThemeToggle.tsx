import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";

interface Props {
  /** "icon" = compact round button (header); "full" = labelled row (mobile drawer). */
  variant?: "icon" | "full";
  className?: string;
}

/** Champagne-styled dark/light theme switch wired to ThemeContext. */
export default function ThemeToggle({ variant = "icon", className = "" }: Props) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-sand transition hover:bg-gold-400/5 hover:text-cream ${className}`}
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        <span>{isDark ? "Giao diện sáng" : "Giao diện tối"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`grid h-8 w-8 place-items-center rounded-full border border-gold-400/25 bg-gold-400/5 text-gold-300 transition-all duration-300 hover:border-gold-400/60 hover:bg-gold-400/10 hover:text-gold-200 ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
