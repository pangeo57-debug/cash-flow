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
        indigo: { 100: '#f6ecd0', 300: '#ecdcb0', 400: '#e0c882', 500: '#c9a24d', 600: '#a98433', 700: '#8a6a24' },
        violet: { 300: '#9fe2cc', 500: '#3fae93', 600: '#2f8f78', 700: '#256f5e' },
        purple: { 700: '#2a1c3a' },
      },
      fontFamily: { sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
