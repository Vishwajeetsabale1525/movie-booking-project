// tailwind.config.js
import { colors, typography } from "./src/theme/tokens.js";

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: colors.primary.main,
        'primary-light': colors.primary.light,
        'primary-dark': colors.primary.dark,
        secondary: colors.secondary.main,
        'secondary-light': colors.secondary.light,
        'secondary-dark': colors.secondary.dark,
        background: colors.background.default,
        'background-paper': colors.background.paper,
        text: colors.text.primary,
        'text-secondary': colors.text.secondary,
      },
      fontFamily: {
        inter: [typography.fontFamily],
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(0,0,0,0.12)',
      },
    },
  },
  plugins: [],
};
