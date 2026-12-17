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
        indigo: { 100: '#dbe8ff', 300: '#9ec5ff', 400: '#5b9bff', 500: '#2f6df6', 600: '#2457d6', 700: '#1b45ad' },
        violet: { 300: '#7de3f4', 500: '#06b6d4', 600: '#0891b2', 700: '#0e7490' },
        purple: { 700: '#0b1f4d' },
      },
      fontFamily: { display: ['"Space Grotesk Variable"', 'Inter', 'system-ui', 'sans-serif'], sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
