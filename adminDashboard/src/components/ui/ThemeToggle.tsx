import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";

/** Champagne-styled dark/light theme switch wired to ThemeContext. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";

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
