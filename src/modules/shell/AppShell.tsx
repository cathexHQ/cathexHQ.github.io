import { useState } from 'react';
import { Shell } from './Shell';
import { useHashRoute } from './useHashRoute';
import type { RouteId } from './router';
import type { ConnectedWallet } from '../wallet/connect';
import { HomePage } from './pages/HomePage';
import { MarketsPage } from './pages/MarketsPage';
import { TradePage } from './pages/TradePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { LaunchpadPage } from './pages/LaunchpadPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupportPage } from './pages/SupportPage';
import { StatusPage } from './pages/StatusPage';
import type { PageContext } from './pages/types';

/**
 * Root app chrome. Rebuilt to match CATHEX V1's real shell (same 4-tab
 * IA — Callouts/Coins/Holders/Wallet — plus a 5th, new Launchpad tab);
 * see `Shell.tsx` and `router.ts` for the full rationale. This file just
 * wires router state + wallet state into `<Shell>` and dispatches the
 * current route to its page component.
 */
export function AppShell() {
  const [wallet, setWallet] = useState<ConnectedWallet | null>(null);
  const [route, navigate] = useHashRoute();

  const ctx: PageContext = { wallet, onWalletConnected: setWallet, navigate };

  return (
    <Shell route={route} navigate={navigate} wallet={wallet} onWalletConnected={setWallet}>
      {renderPage(route, ctx)}
    </Shell>
  );
}

function renderPage(route: RouteId, ctx: PageContext) {
  switch (route) {
    case 'home':
      return <HomePage {...ctx} />;
    case 'markets':
      return <MarketsPage {...ctx} />;
    case 'trade':
      return <TradePage {...ctx} />;
    case 'leaderboard':
      return <LeaderboardPage {...ctx} />;
    case 'portfolio':
      return <PortfolioPage {...ctx} />;
    case 'launchpad':
      return <LaunchpadPage {...ctx} />;
    case 'settings':
      return <SettingsPage {...ctx} />;
    case 'support':
      return <SupportPage />;
    case 'status':
      return <StatusPage />;
    default:
      return <HomePage {...ctx} />;
  }
}
