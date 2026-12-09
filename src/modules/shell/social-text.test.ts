import { describe, expect, it } from 'vitest';
import { countWords, CALLOUT_CHARS, CALLOUT_WORDS } from './social-text';

describe('countWords', () => {
  it('counts zero for an empty string', () => {
    expect(countWords('')).toBe(0);
  });

  it('counts zero for whitespace-only input', () => {
    expect(countWords('   \n\t  ')).toBe(0);
  });

  it('counts a single word', () => {
    expect(countWords('hello')).toBe(1);
  });

  it('counts multiple words separated by varied whitespace', () => {
    expect(countWords('hello   world\nfoo\tbar')).toBe(4);
  });

  it('trims leading/trailing whitespace before counting', () => {
    expect(countWords('  hello world  ')).toBe(2);
  });
});

describe('limits', () => {
  it('exposes sane positive limits', () => {
    expect(CALLOUT_WORDS).toBeGreaterThan(0);
    expect(CALLOUT_CHARS).toBeGreaterThan(0);
  });
});
