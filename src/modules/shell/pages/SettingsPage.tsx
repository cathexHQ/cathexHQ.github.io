import { useState } from 'react';
import { Page } from '../Page';
import type { PageContext } from './types';

/**
 * Settings page, matching CATHEX V1's /settings layout
 * (checkpoint/v1-source-extracted, src/routes/settings.tsx). Profile
 * editing is omitted (no social backend yet). Slippage is a real local
 * preference the trading engine will read once it exists — not wired
 * to anything yet, said plainly rather than implied as active.
 */
const SLIPPAGES = [0.5, 1, 2, 3];

export function SettingsPage({ navigate }: PageContext) {
  const [slippage, setSlippage] = useState(1);

  return (
    <Page title="Pengaturan" wide note="Slippage akan menentukan minimum yang diterima saat swap, begitu mesin trading aktif.">
      <section>
        <h2 className="text-sm font-semibold text-fg">Slippage tolerance</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {SLIPPAGES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSlippage(value)}
              className={`h-9 rounded-md px-3 text-sm ${slippage === value ? 'bg-buy text-ink' : 'border border-line text-fg'}`}
            >
              {value}%
            </button>
          ))}
        </div>
        <p className="mt-2 text-2xs text-faint">Belum dipakai — mesin trading belum dibangun.</p>
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-semibold text-fg">Lainnya</h2>
        <ul className="mt-2 space-y-2 text-sm">
          <li>
            <button type="button" onClick={() => navigate('support')} className="text-buy">
              Support dan risiko
            </button>
          </li>
          <li>
            <button type="button" onClick={() => navigate('leaderboard')} className="text-buy">
              Leaderboard
            </button>
          </li>
          <li>
            <button type="button" onClick={() => navigate('status')} className="text-buy">
              Status modul
            </button>
          </li>
        </ul>
      </section>
    </Page>
  );
}
