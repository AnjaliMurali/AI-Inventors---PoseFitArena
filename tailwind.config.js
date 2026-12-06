/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        arena: {
          cyan: "#5be7f3",
          purple: "#9b70ff",
          night: "#090b16"
        }
      }
    }
  },
  plugins: []
};
