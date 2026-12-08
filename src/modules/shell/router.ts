/**
 * Minimal hash-based router for the CATHEX V2 shell.
 *
 * Deliberately NOT a library (no react-router) — the app has a small,
 * fixed set of top-level pages and a hash router is enough to give each
 * one a real, bookmarkable/shareable URL and back/forward support,
 * without adding a routing dependency this project doesn't need yet.
 *
 * Kept as pure functions (parse/build) so routing logic is unit
 * testable without a DOM — `useHashRoute.ts` is the thin React hook
 * that wires these to the real `window`.
 */

export const ROUTES = [
  'home',
  'discover',
  'trade',
  'portfolio',
  'social',
  'squads',
  'profile',
  'notifications',
  'launchpad',
  'status',
] as const;

export type RouteId = (typeof ROUTES)[number];

const DEFAULT_ROUTE: RouteId = 'home';

const routeSet = new Set<string>(ROUTES);

function isRouteId(value: string): value is RouteId {
  return routeSet.has(value);
}

/**
 * Parses `window.location.hash` (e.g. "#/trade", "#trade", "", "#/") into
 * a known RouteId. Anything empty or unrecognized falls back to the
 * default route rather than throwing — a stale or hand-typed hash
 * should never break navigation.
 */
export function parseRoute(hash: string): RouteId {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  return isRouteId(cleaned) ? cleaned : DEFAULT_ROUTE;
}

/** Builds the hash string for a given route, e.g. 'trade' -> '#/trade'. */
export function buildHash(route: RouteId): string {
  return `#/${route}`;
}
