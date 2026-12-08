import { useState } from 'react';
import { Nav } from './Nav';
import { useHashRoute } from './useHashRoute';
import type { RouteId } from './router';
import type { ConnectedWallet } from '../wallet/connect';
import { CORE_MAINNET } from '../blockchain/core-chain';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { TradePage } from './pages/TradePage';
import { PortfolioPage } from './pages/PortfolioPage';
import { SocialPage } from './pages/SocialPage';
import { SquadsPage } from './pages/SquadsPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { LaunchpadPage } from './pages/LaunchpadPage';
import { StatusPage } from './pages/StatusPage';
import type { PageContext } from './pages/types';

export function AppShell() {
  const [wallet, setWallet] = useState<ConnectedWallet | null>(null);
  const [route, navigate] = useHashRoute();

  const ctx: PageContext = { wallet, onWalletConnected: setWallet, navigate };

  return (
    <div className="flex min-h-screen flex-col bg-cathex-bg text-cathex-text">
      <header className="flex items-center justify-between border-b border-cathex-muted/20 px-4 py-4 md:px-8">
        <button className="text-lg font-semibold" onClick={() => navigate('home')}>
          CATHEX <span className="text-cathex-accent">V2</span>{' '}
          <span className="hidden text-sm font-normal text-cathex-muted sm:inline">— Core Chain</span>
        </button>
        {wallet ? (
          <span className="rounded-full bg-cathex-surface px-3 py-1 text-xs text-cathex-muted">
            {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)} · {CORE_MAINNET.nativeCurrency.symbol}
          </span>
        ) : (
          <span className="text-xs text-cathex-muted">Wallet belum tersambung</span>
        )}
      </header>

      <Nav active={route} onNavigate={navigate} />

      <main className="flex-1 px-4 py-6 md:px-8">{renderPage(route, ctx)}</main>

      <footer className="border-t border-cathex-muted/20 px-4 py-4 text-xs text-cathex-muted md:px-8">
        V1 (Supra) tetap berjalan di produksi dan tidak terpengaruh build ini. CATHEX V2 berjalan
        khusus di Core Chain.{' '}
        <button className="underline" onClick={() => navigate('status')}>
          Status modul
        </button>
      </footer>
    </div>
  );
}

function renderPage(route: RouteId, ctx: PageContext) {
  switch (route) {
    case 'home':
      return <HomePage {...ctx} />;
    case 'discover':
      return <DiscoverPage />;
    case 'trade':
      return <TradePage />;
    case 'portfolio':
      return <PortfolioPage {...ctx} />;
    case 'social':
      return <SocialPage />;
    case 'squads':
      return <SquadsPage />;
    case 'profile':
      return <ProfilePage {...ctx} />;
    case 'notifications':
      return <NotificationsPage />;
    case 'launchpad':
      return <LaunchpadPage {...ctx} />;
    case 'status':
      return <StatusPage />;
    default:
      return <HomePage {...ctx} />;
  }
}
