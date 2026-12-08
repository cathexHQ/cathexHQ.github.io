import type { RouteId } from './router';

export interface NavItem {
  route: RouteId;
  label: string;
}

/** Primary product nav, in display order. "status" is deliberately kept out of
 * this list and linked separately (footer) — it's a dev/transparency page, not
 * a product feature. */
export const PRIMARY_NAV: readonly NavItem[] = Object.freeze([
  { route: 'home', label: 'Beranda' },
  { route: 'discover', label: 'Jelajahi' },
  { route: 'trade', label: 'Trading' },
  { route: 'portfolio', label: 'Portofolio' },
  { route: 'launchpad', label: 'Launchpad' },
  { route: 'social', label: 'Sosial' },
  { route: 'squads', label: 'Squads' },
  { route: 'notifications', label: 'Notifikasi' },
  { route: 'profile', label: 'Profil' },
]);

interface NavProps {
  active: RouteId;
  onNavigate: (route: RouteId) => void;
}

export function Nav({ active, onNavigate }: NavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="flex gap-1 overflow-x-auto border-b border-cathex-muted/20 px-2 md:px-6"
    >
      {PRIMARY_NAV.map((item) => {
        const isActive = item.route === active;
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => onNavigate(item.route)}
            aria-current={isActive ? 'page' : undefined}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              isActive
                ? 'border-cathex-accent text-cathex-text'
                : 'border-transparent text-cathex-muted hover:text-cathex-text'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
