import { useState } from 'react';
import { cn } from '../../../lib/cn';
import type { PageContext } from './types';

/**
 * Coin list ("Markets" in V1). Matches CATHEX V1's /markets page
 * (checkpoint/v1-source-extracted, src/routes/markets.tsx) — same
 * header/tab/search chrome. V1's "Atmos" tab named a Supra-only DEX, so
 * it's renamed "DEX" here (ArcherSwap/IceCreamSwap, once a verified
 * token list exists to filter by venue). No token rows are rendered —
 * see token-discovery/README.md: no verified live Core token-list
 * source is wired up yet, and this screen won't show invented ones.
 */

type CoinTab = 'priced' | 'dex' | 'holders' | 'all';

const TABS: Array<{ id: CoinTab; label: string }> = [
  { id: 'priced', label: 'Priced' },
  { id: 'dex', label: 'DEX' },
  { id: 'holders', label: 'Most holders' },
  { id: 'all', label: 'All' },
];

export function MarketsPage({ navigate }: PageContext) {
  const [tab, setTab] = useState<CoinTab>('priced');
  const [q, setQ] = useState('');

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-center gap-2 overflow-x-auto border-b border-line px-4 py-2">
        <h1 className="mr-2 shrink-0 text-sm font-semibold">Coins</h1>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn('h-8 shrink-0 rounded-md px-2.5 text-sm', tab === item.id ? 'bg-panel font-semibold text-fg' : 'text-muted')}
          >
            {item.label}
          </button>
        ))}
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Cari koin"
          className="ml-auto h-8 min-w-36 rounded-md border border-line bg-panel px-2 text-sm text-fg outline-none"
        />
      </div>
      <div className="scroll min-h-0 flex-1 overflow-y-auto px-4 py-8">
        <p className="text-sm text-muted">
          {q
            ? `Tidak ada koin yang cocok dengan "${q}".`
            : 'Belum ada sumber data token Core yang terverifikasi — tidak ada daftar koin karangan yang ditampilkan di sini.'}
        </p>
        <p className="mt-2 text-xs text-faint">
          Kandidat sumber data yang sudah diriset: CoinGecko on-chain API, CoinMarketCap DexScan, DappRadar — belum ada
          yang final. Lihat <code>src/modules/token-discovery/README.md</code>.
        </p>
        <button type="button" onClick={() => navigate('trade')} className="mt-4 text-sm text-buy underline">
          Lihat halaman trading per-koin →
        </button>
      </div>
    </div>
  );
}
