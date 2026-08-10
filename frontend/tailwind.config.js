/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Sampled directly from /assets/brand/logo.png (see CLAUDE.md section 4.4):
        // brand-700 (#02490F) is the crest's deep forest green, accent-500 (#C8AF04)
        // is its mustard gold. Every other stop is a generated tint/shade of those
        // two exact pixels, not a guess.
        brand: {
          DEFAULT: '#0B651C',
          50: '#F4FBF5',
          100: '#E4F6E7',
          200: '#C0EDC8',
          300: '#7EDD8F',
          400: '#2FC64A',
          500: '#1A892E',
          600: '#0B651C',
          700: '#02490F',
          800: '#03350C',
          900: '#032609',
          950: '#031706',
        },
        accent: {
          DEFAULT: '#C8AF04',
          50: '#FCFBF3',
          100: '#F9F6E2',
          200: '#F4EDBE',
          300: '#F1E27E',
          400: '#F1D727',
          500: '#C8AF04',
          600: '#9D8A07',
          700: '#786A08',
          800: '#554B07',
          900: '#373106',
          950: '#242005',
        },
      },
      keyframes: {
        'particle-drift': {
          '0%': { transform: 'translate3d(0, 0, 0)', opacity: '0' },
          '15%': { opacity: 'var(--particle-opacity, 0.5)' },
          '85%': { opacity: 'var(--particle-opacity, 0.5)' },
          '100%': {
            transform: 'translate3d(var(--drift-x, 10px), -160px, 0)',
            opacity: '0',
          },
        },
      },
      animation: {
        'particle-drift': 'particle-drift 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
