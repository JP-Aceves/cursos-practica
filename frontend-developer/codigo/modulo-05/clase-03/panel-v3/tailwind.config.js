/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        marca: { 100: "#d7f5e6", 600: "#0d8c59" },
      },
    },
  },
  plugins: [],
};
