import type { Config } from 'tailwindcss';

/**
 * Color/type tokens copied verbatim from CATHEX V1's real theme
 * (`checkpoint/v1-source-extracted` branch, src/styles.css's
 * `@theme` block) at the owner's explicit request to match V1's actual
 * layout — these are no longer placeholders. Token NAMES match V1's
 * exactly (bg/panel/panel2/line/fg/muted/faint/buy/sell/cyan/ink) so
 * V1's own class names (bg-panel, text-buy, border-line, …) can be used
 * as-is in V2 components.
 *
 * Deliberately NOT migrated to V1's Tailwind v4 (`@theme` in CSS) —
 * V2 stays on Tailwind v3/PostCSS, which this config already uses, to
 * avoid a risky build-tooling change for a purely visual match.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#080909',
        panel: '#101010',
        'panel-2': '#171717',
        line: '#262626',
        fg: '#f5f5f5',
        muted: '#a3a3a3',
        faint: '#6b6b6b',
        buy: '#3ddc97',
        sell: '#ff5b6e',
        cyan: '#3eecff',
        ink: '#04140c',
      },
      fontFamily: {
        sans: ['Inter', 'Inter Variable', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '0.95rem' }],
      },
      borderRadius: {
        sm: '0.375rem',
        md: '0.5rem',
        lg: '0.75rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
