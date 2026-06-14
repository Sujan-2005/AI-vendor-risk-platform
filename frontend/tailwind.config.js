/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0B0F19",
        cardBg: "rgba(17, 24, 39, 0.7)",
        primary: {
          DEFAULT: "#8B5CF6", // Purple Accent
          hover: "#7C3AED",
        },
        success: {
          DEFAULT: "#10B981", // Emerald Accents
          hover: "#059669",
        },
        warning: {
          DEFAULT: "#F59E0B", // Amber Accents
          hover: "#D97706",
        },
        danger: {
          DEFAULT: "#F43F5E", // Rose Alerts
          hover: "#E11D48",
        },
        muted: "#9CA3AF",
      },
      fontFamily: {
        sans: ["Outfit", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
