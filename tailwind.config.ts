import type { Config } from "tailwindcss";

// Дизайн токени на LoveZone — всички цветове, шрифтове и отстояния идват оттук.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Цветовете идват от CSS променливи (виж globals.css): неонова тъмна тема в магазина, светла в админа.
        cream: { DEFAULT: "rgb(var(--c-cream) / <alpha-value>)", deep: "rgb(var(--c-cream-deep) / <alpha-value>)", line: "rgb(var(--c-cream-line) / <alpha-value>)" },
        ink: { DEFAULT: "rgb(var(--c-ink) / <alpha-value>)", soft: "rgb(var(--c-ink-soft) / <alpha-value>)", mute: "rgb(var(--c-ink-mute) / <alpha-value>)" },
        wine: { DEFAULT: "rgb(var(--c-wine) / <alpha-value>)", dark: "rgb(var(--c-wine-dark) / <alpha-value>)", light: "rgb(var(--c-wine-light) / <alpha-value>)" },
        gold: { DEFAULT: "rgb(var(--c-gold) / <alpha-value>)", dark: "rgb(var(--c-gold-dark) / <alpha-value>)", soft: "rgb(var(--c-gold-soft) / <alpha-value>)" },
        snow: "rgb(var(--c-snow) / <alpha-value>)",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-xl": ["clamp(2rem, 4.3vw, 3.7rem)", { lineHeight: "1.08", letterSpacing: "-0.03em" }],
        "display-l": ["clamp(1.65rem, 3vw, 2.65rem)", { lineHeight: "1.12", letterSpacing: "-0.025em" }],
        "display-m": ["clamp(1.35rem, 2vw, 1.85rem)", { lineHeight: "1.18", letterSpacing: "-0.02em" }],
        eyebrow: ["0.72rem", { lineHeight: "1", letterSpacing: "0.22em" }],
      },
      spacing: { header: "52px", "header-lg": "72px", field: "48px" },
      maxWidth: { shell: "1840px", prose: "68ch" },
      borderRadius: { soft: "var(--r-soft)" },
      transitionTimingFunction: { calm: "cubic-bezier(.22,.61,.36,1)" },
      keyframes: {
        pop: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.28)" }, "100%": { transform: "scale(1)" } },
        rise: { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
        flow: { "0%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" }, "100%": { backgroundPosition: "0% 50%" } },
        drift: { "0%": { transform: "translate3d(0,0,0) scale(1)" }, "50%": { transform: "translate3d(-3%,2%,0) scale(1.08)" }, "100%": { transform: "translate3d(0,0,0) scale(1)" } },
      },
      animation: {
        pop: "pop .45s cubic-bezier(.22,.61,.36,1)",
        rise: "rise .32s cubic-bezier(.22,.61,.36,1)",
        fade: "fade .25s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
