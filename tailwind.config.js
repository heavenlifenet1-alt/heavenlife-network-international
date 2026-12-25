/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'heaven-dark': '#0a1628',
        'heaven-blue': '#1e3a5f',
        'heaven-gold': '#d4af37',
        'heaven-purple': '#6b21a8',
        'heaven-light': '#f8fafc',
      },
      backgroundImage: {
        'gradient-heaven': 'linear-gradient(135deg, #0a1628 0%, #1e3a5f 50%, #6b21a8 100%)',
        'gradient-gold': 'linear-gradient(135deg, #d4af37 0%, #f4d03f 100%)',
        'gradient-purple': 'linear-gradient(135deg, #6b21a8 0%, #9333ea 100%)',
      }
    },
  },
  plugins: [],
}
