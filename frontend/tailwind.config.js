/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        safra: { DEFAULT: "#10B981" },
        atmosfera: { DEFAULT: "#0EA5E9" },
        alerta: { DEFAULT: "#F59E0B" },
        surfaceDark: "#0F172A",
        surfaceLight: "#F8FAFC",
      },
      fontFamily: {
        display: ["Inter", "Montserrat", "sans-serif"],
        body: ["Roboto", "SF Pro", "sans-serif"],
      },
    },
  },
  plugins: [],
};
