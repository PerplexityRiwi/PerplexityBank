/** @type {import('tailwindcss').Config} */

// Cada color lee una variable de src/styles/app.css (bloque :root).
// Para cambiar la marca se edita la variable, no este archivo.
const color = (variable) => `rgb(var(${variable}) / <alpha-value>)`;

module.exports = {
  content: ['./*.html', './pages/**/*.html', './src/modules/**/*.js'],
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
