/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: "#07070F",
        darkCard: "#0E0E22",
        neonCyan: "#00f2fe",
        neonTeal: "#4facfe",
        neonPurple: "#7f00ff",
        neonViolet: "#b900b9",
      },
      boxShadow: {
        neonCyan: "0 0 15px rgba(0, 242, 254, 0.4)",
        neonTeal: "0 0 15px rgba(79, 172, 254, 0.4)",
        neonPurple: "0 0 15px rgba(127, 0, 255, 0.4)",
      }
    },
  },
  plugins: [],
}
