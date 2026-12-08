import { useCallback, useEffect, useState } from 'react';
import { buildHash, parseRoute, type RouteId } from './router';

/**
 * Wires the pure `router.ts` functions to the real browser `window` —
 * the only part of routing that isn't unit tested directly, since it's
 * a thin effect/state binding with nothing left to get wrong once
 * parse/build are already tested.
 */
export function useHashRoute(): [RouteId, (route: RouteId) => void] {
  const [route, setRoute] = useState<RouteId>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteId) => {
    window.location.hash = buildHash(next);
    // hashchange fires for us, but set eagerly too so the UI feels instant.
    setRoute(next);
  }, []);

  return [route, navigate];
}
