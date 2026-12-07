/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Marigold / saffron: the primary action colour.
        brand: {
          50: '#fdf4ec',
          100: '#f9e2cc',
          200: '#f3c79d',
          300: '#eba66a',
          400: '#e68f48',
          500: '#e07a2f',
          600: '#b0521a', // darkened from #c9611b so white text and orange text pass contrast (WCAG AA)
          700: '#a54d14',
          800: '#7e3a10',
          900: '#5a2a0c',
        },
        // Sindoor / deep maroon: the dark surface (hero, footer, bands).
        ink: {
          700: '#4a1a14',
          800: '#35110d',
          900: '#240b08',
        },
        // Cream paper: page background, like a Madhubani canvas.
        paper: {
          50: '#fffdf9',
          100: '#fff8ee',
          200: '#fbefdc',
        },
        // Leaf green for trust / success accents.
        leaf: {
          50: '#effaf3',
          500: '#2f9e63',
          600: '#238250',
          700: '#1c6a42',
        },
      },
      fontFamily: {
        // Baloo 2 has Latin and Devanagari, so English and Hindi headings match.
        display: ['"Baloo 2"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(36,11,8,.04), 0 8px 24px -8px rgba(36,11,8,.12)',
        lift: '0 2px 4px rgba(36,11,8,.06), 0 18px 40px -12px rgba(36,11,8,.25)',
      },
      keyframes: {
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        drive: { '0%': { transform: 'translateX(-6px)' }, '100%': { transform: 'translateX(6px)' } },
        rise: { from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        drive: 'drive 2.4s ease-in-out infinite alternate',
        rise: 'rise .6s ease-out both',
      },
    },
  },
  plugins: [],
};
