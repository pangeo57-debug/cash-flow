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
        indigo: { 100: '#f6ecc9', 300: '#e6c875', 400: '#d6b45f', 500: '#c9a85a', 600: '#a8883c', 700: '#7d6428' },
        violet: { 300: '#9fd3bd', 500: '#3d8a70', 600: '#2f7059', 700: '#24574a' },
        purple: { 700: '#0b2620' },
      },
      fontFamily: { sans: ['Didact Gothic', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
