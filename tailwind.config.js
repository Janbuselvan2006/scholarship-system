/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.jsx", "./src/**/*.js"],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: "#F7F8FC",
          surface: "#FFFFFF",
          border: "#E8EAF2",
          ink: "#1E2238",
          muted: "#6B7280",
          indigo: "#4E4FE0",
          indigoDark: "#3F40C7",
          indigoSoft: "#EEF0FF",
          amber: "#F4A938",
          amberDark: "#DF9221",
          amberSoft: "#FFF4E0",
        },
      },
    },
  },
  plugins: [],
};
