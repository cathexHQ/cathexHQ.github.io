import { useState } from 'react';
import { cn } from '../../../lib/cn';
import { SUPPORTED_DEXES } from '../../dex-integrations/contracts';
import type { PageContext } from './types';

/**
 * Per-coin trading page, matching CATHEX V1's /trade layout
 * (checkpoint/v1-source-extracted, src/routes/trade.tsx): chart area,
 * Callouts/Holders/About tabs, trade ticket as a right-hand sidebar on
 * large screens and a toggled sheet on mobile. No coin is selected yet
 * (token-discovery has no live source — see Markets), so the chart and
 * ticket show what's really available: the two verified Core DEXes and
 * an honest list of what's still missing before a real quote exists.
 */

type Tab = 'callouts' | 'holders' | 'about';

export function TradePage({ navigate }: PageContext) {
  const [tab, setTab] = useState<Tab>('about');
  const [tradeOpen, setTradeOpen] = useState(false);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col lg:flex-row">
      <div className="scroll min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 px-3 pt-2">
          <button type="button" onClick={() => navigate('markets')} className="text-sm text-muted">
            Back
          </button>
        </div>
        <section className="flex min-h-72 items-center justify-center border-b border-line px-4 text-center">
          <p className="text-sm text-muted">
            Belum ada koin terpilih. Chart muncul begitu sumber data token Core terverifikasi tersedia (lihat tab Coins).
          </p>
        </section>
        <div className="flex gap-4 px-4 pt-3">
          {(
            [
              ['callouts', 'Callouts'],
              ['holders', 'Holders'],
              ['about', 'About'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn('border-b-2 border-transparent pb-2 text-sm text-faint', tab === id && 'border-buy font-semibold text-fg')}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'callouts' ? (
          <section className="px-4 py-4 text-sm text-muted">Belum ada komentar — belum ada koin terpilih dan belum ada backend sosial.</section>
        ) : null}
        {tab === 'holders' ? (
          <section className="px-4 py-4 text-sm text-muted">Jumlah holder belum ada di indeks publik — belum ada baris wallet yang dikarang.</section>
        ) : null}
        {tab === 'about' ? (
          <section className="space-y-3 px-4 py-4 text-sm text-muted">
            <p>CATHEX membandingkan rute terbaik antara dua DEX berikut di Core Chain — bukan membangun DEX sendiri:</p>
            {SUPPORTED_DEXES.map((dex) => (
              <div key={dex.id} className="rounded-md border border-line bg-panel p-3 text-xs">
                <p className="font-semibold text-fg">{dex.displayName}</p>
                <p className="num mt-1 text-faint">Router: {dex.router}</p>
                <p className="num text-faint">Factory: {dex.factory}</p>
                <a href={dex.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-1 inline-block text-buy underline">
                  Sumber verifikasi
                </a>
              </div>
            ))}
            <p className="text-xs">
              Mesin quote/routing belum dibangun, dan alamat di atas belum dicek bytecode on-chain (sandbox build ini
              tidak bisa mengakses RPC Core langsung). Tombol trading sengaja nonaktif.
            </p>
          </section>
        ) : null}
        <section className="border-t border-line px-3 py-3 lg:hidden">
          <button type="button" onClick={() => setTradeOpen((open) => !open)} className="h-12 w-full rounded-full bg-buy text-sm font-semibold text-ink">
            {tradeOpen ? 'Sembunyikan trade' : 'Buy / Sell'}
          </button>
          {tradeOpen ? <TradeTicket /> : null}
        </section>
      </div>
      <aside className="hidden min-h-0 w-[300px] shrink-0 border-l border-line lg:flex lg:flex-col">
        <TradeTicket />
      </aside>
    </div>
  );
}

function TradeTicket() {
  return (
    <div className="p-3">
      <p className="text-sm font-semibold text-fg">Trade</p>
      <p className="mt-2 text-xs text-muted">Belum aktif. Syarat sebelum trading nyata:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
        <li>Verifikasi bytecode on-chain router/factory (eth_getCode)</li>
        <li>ABI resmi untuk tiap router</li>
        <li>Mesin pembanding rute + verifikasi transaksi sebelum wallet menandatangani</li>
        <li>Verifikasi hasil transaksi dari chain, bukan status sukses dari frontend</li>
        <li>Sumber data token Core terverifikasi</li>
      </ul>
      <button type="button" disabled className="mt-3 h-10 w-full rounded-md bg-buy text-sm font-semibold text-ink opacity-50">
        Trading belum aktif
      </button>
    </div>
  );
}
