/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "celebration-gradient":
          "radial-gradient(circle at 20% 20%, rgba(236, 72, 153, 0.28), transparent 45%), radial-gradient(circle at 80% 10%, rgba(139, 92, 246, 0.28), transparent 40%), radial-gradient(circle at 50% 90%, rgba(245, 158, 11, 0.20), transparent 50%)",
      },
    },
  },
  plugins: [],
};
