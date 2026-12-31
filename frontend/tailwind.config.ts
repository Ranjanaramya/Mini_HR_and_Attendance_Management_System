import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d7e0f0',
          200: '#b3c4e2',
          300: '#84a0cf',
          400: '#5579b8',
          500: '#35599c',
          600: '#254481',
          700: '#1c3568',
          800: '#14274f',
          900: '#0f1e3d',
          950: '#091329'
        },
        gold: {
          400: '#eab64d',
          500: '#d99b26',
          600: '#b97e17'
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
