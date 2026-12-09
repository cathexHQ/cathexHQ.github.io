/**
 * Design tokens for CATHEX V2.
 *
 * These map to the Tailwind color scale in tailwind.config.ts, which in
 * turn is copied verbatim from CATHEX V1's real theme (see that file's
 * header comment) — not placeholders, and not to be changed without a
 * reason to actually diverge from V1's look.
 */

export const colors = {
  background: 'bg-bg',
  surface: 'bg-panel',
  surfaceAlt: 'bg-panel-2',
  border: 'border-line',
  text: 'text-fg',
  muted: 'text-muted',
  faint: 'text-faint',
  buy: 'text-buy',
  sell: 'text-sell',
  cyan: 'text-cyan',
} as const;

export const radius = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  pill: 'rounded-full',
} as const;

export const spacing = {
  pagePadding: 'px-4 py-6 md:px-8',
  stack: 'space-y-4',
} as const;
