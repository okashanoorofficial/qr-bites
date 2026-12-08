import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import { fontFamily } from "tailwindcss/defaultTheme";

/** Reads `--token: R G B` triplets so `bg-primary/20` and `shadow-primary/10` get real alpha. */
const token = (name: string): string => `rgb(var(--${name}) / <alpha-value>)`;

const config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: token("background"),
        foreground: token("foreground"),
        card: { DEFAULT: token("card"), foreground: token("card-foreground") },
        popover: { DEFAULT: token("popover"), foreground: token("popover-foreground") },
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        secondary: { DEFAULT: token("secondary"), foreground: token("secondary-foreground") },
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        destructive: { DEFAULT: token("destructive"), foreground: token("destructive-foreground") },
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
      },
      fontFamily: {
        sans: ["var(--font-quicksand)", ...fontFamily.sans],
      },
      borderRadius: {
        card: "var(--radius)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 6px)",
        sm: "calc(var(--radius) - 12px)",
      },
      boxShadow: {
        soft: "0 10px 30px -10px rgb(var(--primary) / 0.30), 0 2px 8px -2px rgb(var(--foreground) / 0.06)",
        cta: "0 10px 22px -8px rgb(var(--accent) / 0.60)",
        sheet:
          "0 -20px 60px -20px rgb(var(--primary) / 0.45), 0 -4px 16px -6px rgb(var(--foreground) / 0.10)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.55" },
          "100%": { transform: "scale(1.9)", opacity: "0" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
        "pulse-ring": "pulse-ring 1.4s cubic-bezier(0.2, 0.6, 0.3, 1) 2 forwards",
      },
    },
  },
  plugins: [animate],
} satisfies Config;

export default config;
