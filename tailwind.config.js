/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { mono: ['"Courier New"', 'ui-monospace', 'monospace'] },
      colors: { ember: '#ff7a2f', frost: '#9fb7d6', bone: '#e8e2d4', ink: '#07080b', blood: '#8c1c1c' },
    },
  },
  plugins: [],
};
