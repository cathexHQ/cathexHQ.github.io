/**
 * Callout composer limits/word-counter, ported from CATHEX V1
 * (checkpoint/v1-source-extracted, src/lib/social/text.ts). Only the
 * pure, backend-independent pieces — V1's session/post message
 * builders are for its signed-social backend, which V2 doesn't have
 * yet (see shell/README).
 */

export const CALLOUT_WORDS = 500;
export const CALLOUT_CHARS = 8_000;

export function countWords(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
