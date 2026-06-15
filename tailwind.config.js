/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sui: {
          blue: "#4DA2FF",
          dark: "#0D1117",
          card: "#161B22",
          border: "#21262D",
          text: "#C9D1D9",
          muted: "#8B949E",
        }
      },
      fontFamily: {
        mono: ["JetBrains Mono", "monospace"],
      }
    },
  },
  plugins: [],
}