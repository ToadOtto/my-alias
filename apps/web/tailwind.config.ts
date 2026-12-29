import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/shared/src/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-instrument-serif)", "Georgia", "Times New Roman", "serif"],
        serif: ["var(--font-instrument-serif)", "Georgia", "Times New Roman", "serif"],
        mono: ["var(--font-instrument-serif)", "Georgia", "Times New Roman", "serif"],
      },
      animation: {
        "pop-in": "popIn 160ms ease-out",
      },
      keyframes: {
        popIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
