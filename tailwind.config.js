/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        scaleUp: { "0%": { opacity: "0", transform: "scale(0.97)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(24px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        fadeIn: "fadeIn 0.2s ease-out",
        scaleUp: "scaleUp 0.18s ease-out",
        slideUp: "slideUp 0.22s ease-out",
      },
      colors: {
        background: "#0A0C10",
        surface: "#12151D",
        "surface-card": "#181C26",
        "surface-border": "rgba(255, 255, 255, 0.08)",
        running: {
          light: "#38BDF8",
          DEFAULT: "#0284C7",
          dark: "#0369A1",
          accent: "#38BDF8",
        },
        strength: {
          light: "#FB923C",
          DEFAULT: "#EA580C",
          dark: "#C2410C",
          accent: "#F97316",
        },
        brand: {
          cyan: "#00F2FE",
          purple: "#8B5CF6",
          emerald: "#10B981",
        }
      },
    },
  },
  plugins: [],
};

