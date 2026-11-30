/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Master AWS Presentation Palette
        navy: {
          DEFAULT: '#171C26',
          dark: '#11151D',
          card: '#1B2230',
          hover: '#242D40',
          border: 'rgba(255, 255, 255, 0.16)',
          grid: 'rgba(255, 255, 255, 0.13)',
        },
        primary: {
          DEFAULT: '#A855F7',
          light: '#C084FC',
          dark: '#9333EA',
          glow: 'rgba(168, 85, 247, 0.35)',
        },
        magenta: {
          DEFAULT: '#EC45E8',
          light: '#F472B6',
          dark: '#DB2777',
        },
        orange: {
          DEFAULT: '#FF9800',
          light: '#FFB74D',
          dark: '#F57C00',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#B8C0CC',
          muted: '#8E99A8',
        },
        // Backwards compatibility mappings
        'bg-offwhite': '#171C26',
        'accent-lime': '#A855F7',
        'accent-yellow': '#FF9800',
        dark: {
          DEFAULT: '#FFFFFF',
          muted: '#B8C0CC',
        }
      },
      fontFamily: {
        mono: ['"Space Mono"', '"IBM Plex Mono"', 'monospace'],
        display: ['"Space Mono"', '"IBM Plex Mono"', 'monospace'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      borderColor: {
        grid: 'rgba(255, 255, 255, 0.13)',
        subtle: 'rgba(255, 255, 255, 0.16)',
      },
      boxShadow: {
        'glow-purple': '0 0 24px -4px rgba(168, 85, 247, 0.4)',
        'glow-magenta': '0 0 24px -4px rgba(236, 69, 232, 0.4)',
        'glow-orange': '0 0 24px -4px rgba(255, 152, 0, 0.4)',
        'card-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.5)',
      }
    },
  },
  plugins: [],
};
