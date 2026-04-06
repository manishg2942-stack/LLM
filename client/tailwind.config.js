/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#08111f",
        mist: "#e2e8f0",
        accent: "#f97316",
        accentSoft: "#fed7aa",
        panel: "#0f172a"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(251, 146, 60, 0.15), 0 20px 45px rgba(8, 17, 31, 0.45)"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at top left, rgba(249, 115, 22, 0.24), transparent 28%), radial-gradient(circle at 80% 10%, rgba(14, 165, 233, 0.18), transparent 22%), linear-gradient(135deg, #020617, #0f172a 40%, #111827)"
      }
    }
  },
  plugins: []
};
