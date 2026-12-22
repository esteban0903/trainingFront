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
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        scaleUp: { "0%": { opacity: "0", transform: "scale(0.97)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(24px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        fadeUp: { "0%": { opacity: "0", transform: "translateY(10px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      boxShadow: {
        glow: "0 8px 30px -8px rgba(249, 115, 22, 0.55)",
        "glow-sky": "0 8px 30px -8px rgba(56, 189, 248, 0.5)",
        float: "0 10px 40px -10px rgba(0, 0, 0, 0.7), 0 2px 8px rgba(0, 0, 0, 0.35)",
      },
      animation: {
        fadeIn: "fadeIn 0.2s ease-out",
        scaleUp: "scaleUp 0.18s ease-out",
        slideUp: "slideUp 0.22s ease-out",
        fadeUp: "fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) backwards",
        shimmer: "shimmer 1.8s linear infinite",
      },
      colors: {
        // Surfaces (darkest -> lightest)
        canvas: "#090B10", // page background and "wells" inside cards
        "canvas-2": "#0D1017", // header / nav bars
        surface: "rgb(18 21 28 / <alpha-value>)", // cards
        "surface-2": "#181C26", // raised / hover / today highlight
        // Hairlines
        line: "rgba(255, 255, 255, 0.07)",
        "line-strong": "rgba(255, 255, 255, 0.13)",
        // Legacy names kept so nothing breaks
        background: "#090B10",
        "surface-card": "#181C26",
        "surface-border": "rgba(255, 255, 255, 0.08)",
        // Domain colours: gym = orange, running = sky
        running: { light: "#38BDF8", DEFAULT: "#0284C7", dark: "#0369A1", accent: "#38BDF8" },
        strength: { light: "#FB923C", DEFAULT: "#EA580C", dark: "#C2410C", accent: "#F97316" },
        brand: { cyan: "#38BDF8", purple: "#8B5CF6", emerald: "#10B981" },
      },
    },
  },
  plugins: [],
};
