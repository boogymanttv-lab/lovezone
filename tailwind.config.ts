import type { Config } from "tailwindcss";

// Дизайн токени на LoveZone — всички цветове, шрифтове и отстояния идват оттук.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: "#FAF8F5", deep: "#F3EEE7", line: "#E8E0D4" },
        ink: { DEFAULT: "#1A1817", soft: "#4A4542", mute: "#6A635D" },
        wine: { DEFAULT: "#7A1C32", dark: "#5E1426", light: "#F4E7EA" },
        gold: { DEFAULT: "#C5A065", dark: "#8A6A2B", soft: "#E6D5B5" },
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
      borderRadius: { soft: "3px" },
      transitionTimingFunction: { calm: "cubic-bezier(.22,.61,.36,1)" },
      keyframes: {
        pop: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.28)" }, "100%": { transform: "scale(1)" } },
        rise: { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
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
