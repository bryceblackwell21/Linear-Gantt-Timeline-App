/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gantt: {
          bg: "#0c0e13",
          surface: "#14171e",
          surface2: "#1a1e27",
          border: "#252a35",
          text: "#e2e6ee",
          muted: "#6b7280",
          dim: "#404756",
          accent: "#818cf8",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "monospace"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
