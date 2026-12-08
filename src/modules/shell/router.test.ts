import { describe, expect, it } from 'vitest';
import { buildHash, parseRoute, ROUTES } from './router';

describe('parseRoute', () => {
  it('parses a standard "#/route" hash', () => {
    expect(parseRoute('#/trade')).toBe('trade');
  });

  it('parses a hash missing the slash ("#trade")', () => {
    expect(parseRoute('#trade')).toBe('trade');
  });

  it('defaults to "home" for an empty hash', () => {
    expect(parseRoute('')).toBe('home');
  });

  it('defaults to "home" for just "#/"', () => {
    expect(parseRoute('#/')).toBe('home');
  });

  it('defaults to "home" for an unrecognized route rather than throwing', () => {
    expect(parseRoute('#/this-route-does-not-exist')).toBe('home');
  });

  it('recognizes every declared route', () => {
    for (const route of ROUTES) {
      expect(parseRoute(`#/${route}`)).toBe(route);
    }
  });
});

describe('buildHash', () => {
  it('builds a hash for a given route', () => {
    expect(buildHash('portfolio')).toBe('#/portfolio');
  });

  it('round-trips with parseRoute for every route', () => {
    for (const route of ROUTES) {
      expect(parseRoute(buildHash(route))).toBe(route);
    }
  });
});
