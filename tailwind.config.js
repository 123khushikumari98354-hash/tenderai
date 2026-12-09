/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        navy: {
          950: "#060E1A",
          900: "#0A1628",
          800: "#0F213E",
          700: "#173058",
        },
      },
    },
  },
  plugins: [],
};
