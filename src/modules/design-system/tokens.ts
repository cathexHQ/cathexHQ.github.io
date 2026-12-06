/**
 * Design tokens for CATHEX V2.
 *
 * These map to the Tailwind `cathex.*` color scale in tailwind.config.ts.
 * Values there are still placeholders (see the TODO in that file) — this
 * module exists so every component reads color/spacing from ONE place
 * instead of hardcoding Tailwind classes ad hoc, per the project
 * directive's "reusable design tokens and components" requirement.
 */

export const colors = {
  background: 'bg-cathex-bg',
  surface: 'bg-cathex-surface',
  text: 'text-cathex-text',
  muted: 'text-cathex-muted',
  accent: 'text-cathex-accent',
  accentBg: 'bg-cathex-accent',
} as const;

export const radius = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-2xl',
} as const;

export const spacing = {
  pagePadding: 'px-4 py-6 md:px-8',
  stack: 'space-y-4',
} as const;
