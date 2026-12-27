import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "#F3F4F9",
        graphite: {
          DEFAULT: "#1F242D",
          hover: "#2B313C",
        },
        brand: {
          DEFAULT: "#4F46E5",
          hover: "#4338CA",
          bar: "#6366F1",
          light: "#818CF8",
          soft: "#EEF2FF",
        },
        delta: {
          pos: "#00A846",
          posBright: "#00C853",
          neg: "#E11D48",
          negBright: "#FF1744",
        },
      },
      boxShadow: {
        bento: "0 4px 24px -4px rgba(15, 23, 42, 0.05)",
        "bento-dark": "0 12px 30px -8px rgba(31, 36, 45, 0.28)",
        "delta-pos": "0 0 10px rgba(0, 200, 83, 0.22)",
        "delta-neg": "0 0 10px rgba(255, 23, 68, 0.20)",
      },
    },
  },
  plugins: [],
};

export default config;
