import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: [
          "var(--font-jetbrains-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },
      colors: {
        canvas: "#F8F8FA",
        graphite: {
          DEFAULT: "#141519",
          hover: "#27272A",
        },
        brand: {
          DEFAULT: "#7C3AED",
          hover: "#6D28D9",
          bar: "#7C3AED",
          light: "#A78BFA",
          soft: "#F5F3FF",
        },
        delta: {
          pos: "#059669",
          posBright: "#10B981",
          neg: "#E11D48",
          negBright: "#F43F5E",
        },
      },
      boxShadow: {
        bento: "0 1px 2px rgba(20, 21, 25, 0.03)",
        "bento-dark": "0 10px 28px -8px rgba(20, 21, 25, 0.32)",
        "delta-pos": "none",
        "delta-neg": "none",
      },
    },
  },
  plugins: [],
};

export default config;
