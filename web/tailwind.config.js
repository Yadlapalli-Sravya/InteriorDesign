/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FDFCF9",
          100: "#FAF8F4",
          200: "#F4EFE8",
          300: "#EAE2D6",
        },
        sand: {
          100: "#EFE9DF",
          200: "#E4D9C8",
          300: "#D4C5AE",
          400: "#BEA98C",
        },
        charcoal: {
          700: "#3E3A34",
          800: "#2B2823",
          900: "#1F1D1A",
          950: "#141210",
        },
        bronze: {
          400: "#C5A375",
          500: "#A88454",
          600: "#8F6D41",
          700: "#735632",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"DM Sans"', '"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        editorial: "0 12px 36px -10px rgba(31, 29, 26, 0.08)",
        "editorial-lg": "0 24px 60px -16px rgba(31, 29, 26, 0.14)",
      },
    },
  },
  plugins: [],
};
