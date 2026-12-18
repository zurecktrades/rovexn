/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        card: 'var(--bg-card)',
        surface: 'var(--bg-secondary)',
        primary: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        line: 'var(--border-color)',
        brand: {
          navy: '#071B49',
          orange: '#FF6900',
          'orange-hover': '#E55D00',
        },
      },
    },
  },
  plugins: [],
};
