import { MessagesSquare, Rocket, Trophy, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { NotifyBell } from './NotifyBell';
import { WalletMenu } from './WalletMenu';
import type { RouteId } from './router';
import type { ConnectedWallet } from '../wallet/connect';

/**
 * App chrome (header + bottom nav), ported to match CATHEX V1's real
 * shell (checkpoint/v1-source-extracted, src/components/shell.tsx) at
 * the owner's request — same 4-tab IA (Callouts/Coins/Holders/Wallet),
 * same header layout, same mobile bottom-tab pattern. Two differences
 * from V1, both intentional: "Core mainnet" instead of "Supra mainnet",
 * and a 5th tab, Launchpad, which didn't exist in V1 at all.
 */

function CoinsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden>
      <circle cx="9.1" cy="13.4" r="5.15" />
      <circle cx="14.9" cy="10.2" r="5.15" />
    </svg>
  );
}

type TabIcon = (props: { className?: string }) => ReactNode;

const TABS = [
  { to: 'home', label: 'Callouts', icon: MessagesSquare },
  { to: 'markets', label: 'Coins', icon: CoinsIcon },
  { to: 'leaderboard', label: 'Holders', icon: Trophy },
  { to: 'portfolio', label: 'Wallet', icon: Wallet },
  { to: 'launchpad', label: 'Launchpad', icon: Rocket },
] as const satisfies ReadonlyArray<{ to: RouteId; label: string; icon: TabIcon }>;

function tabActive(route: RouteId, to: RouteId) {
  if (to === 'markets') return route === 'markets' || route === 'trade';
  return route === to;
}

export function Shell({
  route,
  navigate,
  wallet,
  onWalletConnected,
  children,
}: {
  route: RouteId;
  navigate: (route: RouteId) => void;
  wallet: ConnectedWallet | null;
  onWalletConnected: (wallet: ConnectedWallet) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-bg text-fg">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 md:px-5">
        <button type="button" onClick={() => navigate('home')} className="shrink-0 text-lg font-semibold tracking-tight">
          CATHEX
        </button>
        <span className="shrink-0 text-xs text-muted">Core mainnet</span>
        <nav className="ml-2 hidden items-center gap-1 md:flex">
          {TABS.map((tab) => {
            const active = tabActive(route, tab.to);
            return (
              <button
                key={tab.to}
                type="button"
                onClick={() => navigate(tab.to)}
                className={cn('rounded-md px-3 py-1.5 text-sm text-muted', active && 'bg-panel font-semibold text-fg')}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <WalletMenu wallet={wallet} onConnected={onWalletConnected} />
          <NotifyBell />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      <nav className="flex items-center justify-around border-t border-line px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tabActive(route, tab.to);
          return (
            <button
              key={tab.to}
              type="button"
              onClick={() => navigate(tab.to)}
              className={cn(
                'flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-2xs text-faint',
                active && 'text-buy',
              )}
            >
              <Icon className="size-5" />
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
