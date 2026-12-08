/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#173F35",
          light: "#22574A",
          dark: "#0F2B24",
        },
        ivory: {
          DEFAULT: "#F8F5EF",
          paper: "#FCF9F3",
          warm: "#F1EAE0",
        },
        gold: {
          DEFAULT: "#C6A66B",
          soft: "#DFCA9F",
          deep: "#A48349",
        },
        sage: {
          DEFAULT: "#A8B5A0",
          soft: "#DCE3D7",
        },
        charcoal: "#292B29",
        rose: {
          dusty: "#D8B9B4",
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Noto Serif"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Malayalam"', '"Noto Sans Tamil"', '"Noto Sans Devanagari"', "sans-serif"],
      },
      boxShadow: {
        editorial: "0 12px 40px -12px rgba(23, 63, 53, 0.10)",
        card: "0 4px 20px -4px rgba(41, 43, 41, 0.06)",
      },
    },
  },
  plugins: [],
};
