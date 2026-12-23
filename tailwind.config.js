/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        ground: "#0E0E10",
        card: "#17171A",
        card2: "#101012",
        line: "#26262B",
        ink: "#EAEAEA",
        muted: "#9A9AA0",
        faint: "#6C6C73",
        brand: "#3178C6",
        accent: "#64B0FF",
        highlight: "#7CC4FF",
        danger: "#FF4D4D",
        good: "#3DD68C",
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "SF Mono",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      borderRadius: {
        card: "12px",
        panel: "8px",
      },
      maxWidth: {
        prose: "64ch",
      },
    },
  },
  plugins: [],
};
