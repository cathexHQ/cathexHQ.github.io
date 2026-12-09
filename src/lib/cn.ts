/** Ported verbatim from CATHEX V1 (checkpoint/v1-source-extracted, src/lib/cn.ts). */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}
