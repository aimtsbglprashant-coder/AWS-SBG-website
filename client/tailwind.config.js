/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6325E8',
          dark: '#4F18C4',
          light: '#7F45F0',
        },
        'primary-dark': '#4F18C4',
        accent: {
          lime: '#B7FF26',
          yellow: '#FFD329',
        },
        'accent-lime': '#B7FF26',
        'accent-yellow': '#FFD329',
        dark: {
          DEFAULT: '#17131F',
          muted: '#6B6875',
        },
        'bg-offwhite': '#FFFEFA',
        brand: {
          purple: '#6325E8',
          purpleDark: '#4F18C4',
          lime: '#B7FF26',
          limeDark: '#9FE617',
          yellow: '#FFD329',
          yellowDark: '#E6BA15',
          dark: '#17131F',
          bg: '#FFFEFA',
          white: '#FFFFFF',
          gray: '#6B6875',
          lightGray: '#F4F2F7',
          border: '#17131F',
        }
      },
      boxShadow: {
        'brutal-sm': '2px 2px 0px 0px #17131F',
        'brutal': '4px 4px 0px 0px #17131F',
        'brutal-lg': '6px 6px 0px 0px #17131F',
        'brutal-xl': '8px 8px 0px 0px #17131F',
        'brutal-lime': '4px 4px 0px 0px #B7FF26',
        'brutal-purple': '4px 4px 0px 0px #6325E8',
        'brutal-yellow': '4px 4px 0px 0px #FFD329',
        'neo-sm': '2px 2px 0px 0px #17131F',
        'neo': '4px 4px 0px 0px #17131F',
        'neo-md': '4px 4px 0px 0px #17131F',
        'neo-lg': '6px 6px 0px 0px #17131F',
        'neo-xl': '8px 8px 0px 0px #17131F',
      },
      borderWidth: {
        '3': '3px',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Outfit', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Outfit', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
