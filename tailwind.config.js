/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#fdebee",
          100: "#fbd0d7",
          200: "#f4a5b1",
          300: "#ea7283",
          400: "#d8425a",
          500: "#cf1f3a",
          600: "#C8102E",
          700: "#a40d24",
          800: "#82091c",
          900: "#5e0613",
        },
        rule: {
          required:    "#C8102E",
          conditional: "#d97706",
          default:     "#059669",
          hidden:      "#9333ea",
          override:    "#0e7490",
          suppressed:  "#6b7280",
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      animation: {
        "pulse-slow": "pulse 2s ease-in-out infinite",
        "slide-up": "slide-up 0.25s ease-out",
        "slide-down": "slide-down 0.25s ease-out",
      },
      keyframes: {
        "slide-up":   { "from": { transform: "translateY(8px)", opacity: "0" }, "to": { transform: "translateY(0)", opacity: "1" } },
        "slide-down": { "from": { transform: "translateY(-8px)", opacity: "0" }, "to": { transform: "translateY(0)", opacity: "1" } },
      },
    },
  },
  plugins: [],
};
