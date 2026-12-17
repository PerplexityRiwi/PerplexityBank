
/** @type {import('tailwindcss').Config} */

const color = (variable) => `rgb(var(${variable}) / <alpha-value>)`;

module.exports = {
  darkMode: 'class',

  content: [
    './*.html',
    './pages/**/*.html',
    './src/**/*.js'
  ],

  theme: {
    extend: {
      colors: {
        fondo: color('--color-fondo'),
        superficie: color('--color-superficie'),
        tinta: color('--color-tinta'),
        acento: {
          DEFAULT: color('--color-acento'),
          100: color('--color-acento-100'),
          300: color('--color-acento-300'),
          400: color('--color-acento-400'),
          600: color('--color-acento-600'),
          700: color('--color-acento-700'),
        },
        neutro: {
          300: color('--color-neutro-300'),
          600: color('--color-neutro-600'),
          700: color('--color-neutro-700'),
        },
      },
      fontFamily: {
        sans: ['Archivo', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0',
      },
      letterSpacing: {
        cartel: '-0.05em',
      },
    },
  },

  plugins: [],
};
