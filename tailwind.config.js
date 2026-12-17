/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
const slate = Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((n) => [n, v(`slate-${n}`)]))

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Accent: cobalt blue with a cyan edge ("flow"), income mint, expense coral.
      colors: {
        slate, fg: v('fg'), page: v('page'),
        indigo: { 100: '#dfe3ff', 300: '#b9c2ff', 400: '#7f90f5', 500: '#3a4bd0', 600: '#2b3aa8', 700: '#202c80' },
        violet: { 300: '#c3c9f2', 500: '#6471c4', 600: '#4f5bb0', 700: '#3d4890' },
        purple: { 700: '#141a54' },
      },
      fontFamily: { sans: ['Manrope Variable', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
