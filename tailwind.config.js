/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
const slate = Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((n) => [n, v(`slate-${n}`)]))

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // The accent family is jade green (the same look as the sibling app RoutePal):
      // the old indigo/violet/purple names stay, only their colours change.
      colors: {
        slate, fg: v('fg'), page: v('page'),
        indigo: { 100: '#d7f5e8', 300: '#7ee0b8', 400: '#34c995', 500: '#12a77a', 600: '#0b8764', 700: '#086a50' },
        violet: { 300: '#6ee7d0', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e' },
        purple: { 700: '#064e3b' },
      },
      fontFamily: { sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
