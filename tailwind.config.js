/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        krithi: ['"Lora"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        cosmos: {
          950: '#050711',
          900: '#0b0f22',
        },
        rithi: {
          rose: '#f472b6',
          violet: '#a855f7',
          gold: '#f5c26b',
          ink: '#fff7fb',
        },
        krithi: {
          moon: '#7dd3fc',
          lavender: '#c4b5fd',
          teal: '#2dd4bf',
          ink: '#f0faff',
        },
      },
    },
  },
  plugins: [],
};
