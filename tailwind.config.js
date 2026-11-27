/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#101B2B',
          dark: '#0A1220',
          sidebar: '#111D2D',
          light: '#1A2A3F',
        },
        gold: {
          DEFAULT: '#B99A62',
          light: '#D4BA8A',
          dark: '#9A7D4E',
          50: '#FBF7F0',
          100: '#F5ECD9',
        },
        slate: {
          DEFAULT: '#64748B',
        },
        surface: {
          DEFAULT: '#F6F7F9',
          card: '#FFFFFF',
        },
        content: {
          primary: '#202B3C',
          secondary: '#7B8493',
        },
        border: {
          DEFAULT: '#E7EAF0',
          dark: '#D1D5DB',
        },
        success: {
          DEFAULT: '#059669',
          light: '#D1FAE5',
          bg: '#ECFDF5',
        },
        warning: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
          bg: '#FFFBEB',
        },
        danger: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2',
          bg: '#FEF2F2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      borderRadius: {
        DEFAULT: '10px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.06), 0 2px 4px rgba(0, 0, 0, 0.03)',
        modal: '0 20px 60px rgba(0, 0, 0, 0.15)',
        dropdown: '0 10px 30px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
};
