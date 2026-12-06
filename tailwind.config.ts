import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // CATHEX brand tokens — placeholder values.
        // TODO(design): replace with exact values pulled from the V1
        // reference screenshots / stylesheet once a designer confirms them.
        // Do not treat these as final brand colors.
        cathex: {
          bg: '#0b0e14',
          surface: '#121622',
          accent: '#6ee7ff',
          text: '#e6edf3',
          muted: '#8b96a8',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
