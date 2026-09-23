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

