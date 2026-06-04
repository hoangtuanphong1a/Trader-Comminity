/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Theme tokens are CSS variables (RGB channels) defined in index.css.
        // rgb(var(--x) / <alpha-value>) keeps every existing /opacity modifier working
        // while letting the whole palette flip between dark (:root) and light (:root.light).
        ink: {
          950: "rgb(var(--ink-950) / <alpha-value>)",
          900: "rgb(var(--ink-900) / <alpha-value>)",
          850: "rgb(var(--ink-850) / <alpha-value>)",
          800: "rgb(var(--ink-800) / <alpha-value>)",
          700: "rgb(var(--ink-700) / <alpha-value>)",
          600: "rgb(var(--ink-600) / <alpha-value>)",
        },
        gold: {
          50: "rgb(var(--gold-50) / <alpha-value>)",
          100: "rgb(var(--gold-100) / <alpha-value>)",
          200: "rgb(var(--gold-200) / <alpha-value>)",
          300: "rgb(var(--gold-300) / <alpha-value>)",
          400: "rgb(var(--gold-400) / <alpha-value>)",
          500: "rgb(var(--gold-500) / <alpha-value>)",
          600: "rgb(var(--gold-600) / <alpha-value>)",
          700: "rgb(var(--gold-700) / <alpha-value>)",
          800: "rgb(var(--gold-800) / <alpha-value>)",
        },
        cream: "rgb(var(--cream) / <alpha-value>)",
        sand: "rgb(var(--sand) / <alpha-value>)",
        ash: "rgb(var(--ash) / <alpha-value>)",
        // Fixed deep warm near-black for text on the (always-light) gold gradient — never flips.
        cocoa: "#1c1408",
        // Fixed dark scrim for modal dimming backdrops & dark media overlays — stays dark in both themes.
        scrim: "#050504",
        // Fixed light text/icon color for content sitting on a dark scrim overlay — never flips.
        chalk: "#f4efe3",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Segoe UI"', "system-ui", "sans-serif"],
        sans: ['"Manrope"', '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "Consolas", "ui-monospace", "monospace"],
        serif: ['"Playfair Display"', "Georgia", "serif"],
      },
      letterSpacing: {
        tightest: "-0.05em",
        kicker: "0.28em",
      },
      borderRadius: {
        pill: "999px",
      },
      boxShadow: {
        gold: "0 18px 60px -18px rgba(225, 195, 124, 0.45)",
        "gold-sm": "0 8px 30px -12px rgba(225, 195, 124, 0.35)",
        ring: "inset 0 0 0 1px rgba(225, 195, 124, 0.18)",
        // Full shadow string is themed via a CSS variable (warm + soft in light mode).
        lift: "var(--shadow-lift)",
      },
      backgroundImage: {
        "gold-grad": "linear-gradient(135deg, #f6eccf 0%, #e1c37c 42%, #b8923f 100%)",
        "gold-sheen":
          "linear-gradient(100deg, transparent 20%, rgba(246,236,207,0.5) 50%, transparent 80%)",
        "radial-gold":
          "radial-gradient(60% 60% at 50% 0%, rgba(225,195,124,0.16) 0%, rgba(225,195,124,0) 70%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(28px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(225,195,124,0.5)" },
          "100%": { boxShadow: "0 0 0 16px rgba(225,195,124,0)" },
        },
        draw: {
          from: { strokeDashoffset: "1200" },
          to: { strokeDashoffset: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.9s cubic-bezier(0.16,1,0.3,1) both",
        "fade-in": "fade-in 1.2s ease both",
        marquee: "marquee 38s linear infinite",
        shimmer: "shimmer 3.5s linear infinite",
        float: "float 7s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.2s ease-out infinite",
        draw: "draw 1.9s cubic-bezier(0.16,1,0.3,1) forwards",
      },
    },
  },
  plugins: [],
};
