/**
 * Small display-formatting helpers, ported from CATHEX V1
 * (checkpoint/v1-source-extracted, src/lib/supra/format.ts) — these are
 * generic number/address formatting, not Supra-specific, so they carry
 * over unchanged.
 */

export function trimAmount(value: string) {
  if (!value.includes('.')) return value;
  const [whole, frac] = value.split('.');
  const cut = frac!.slice(0, 6).replace(/0+$/, '');
  return cut ? `${whole}.${cut}` : whole;
}

export function compact(n: number) {
  return new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

export function fullNum(n: number) {
  return new Intl.NumberFormat('en').format(n);
}

/** USD display, two decimals. `signed` prefixes a gain or loss. */
export function formatUsd(value: number, signed = false) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!signed) return value < 0 ? `-$${abs}` : `$${abs}`;
  if (value > 0) return `+$${abs}`;
  if (value < 0) return `-$${abs}`;
  return '$0.00';
}

export function shortAddr(value: string) {
  if (value.length <= 14) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}
