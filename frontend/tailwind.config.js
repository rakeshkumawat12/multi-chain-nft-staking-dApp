/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cyber: {
          bg: '#0a0e17',
          surface: '#141b2d',
          border: '#1e2a3a',
          accent: '#00ffd1',
          'accent-dim': '#00b89f',
          text: '#e4e8f0',
          'text-dim': '#8b95a8',
        },
        light: {
          bg: '#fafbfc',
          surface: '#ffffff',
          border: '#e1e4e8',
          accent: '#0066ff',
          text: '#1a1f2e',
        },
      },
      fontSize: {
        'display': 'clamp(2.5rem, 6vw, 5rem)',
        'heading': 'clamp(1.8rem, 4vw, 3.5rem)',
        'subheading': 'clamp(1.4rem, 3vw, 2.5rem)',
      },
      letterSpacing: {
        tightest: '-0.03em',
        wide: '0.1em',
      },
      animation: {
        'slide-in-up': 'slideInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.6s ease-out',
        'glow': 'glow 2s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s infinite',
      },
      keyframes: {
        slideInUp: {
          'from': { opacity: '0', transform: 'translateY(30px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          'from': { opacity: '0' },
          'to': { opacity: '1' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0, 255, 209, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(0, 255, 209, 0.6)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1', filter: 'brightness(1)' },
          '50%': { opacity: '0.8', filter: 'brightness(1.2)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
      },
      backdropBlur: {
        'cyber': '20px',
      },
    },
  },
  plugins: [],
};
