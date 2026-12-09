import { CatMark } from '../../design-system/TokenMark';
import { shortAddr } from '../../../lib/format';
import type { PageContext } from './types';

/**
 * Holder leaderboard, matching CATHEX V1's /leaderboard page
 * (checkpoint/v1-source-extracted, src/routes/leaderboard.tsx) —
 * including its own honest "not live" messaging, which V1 already used
 * instead of inventing sample traders. Ported near-verbatim; only
 * SUPRA → CATHEX-on-Core wording changes.
 */
export function LeaderboardPage({ wallet }: PageContext) {
  return (
    <div className="scroll h-full w-full overflow-y-auto px-4 pt-4 md:px-8 lg:px-10">
      <div className="flex items-end justify-between">
        <h1 className="text-lg font-semibold">CATHEX holders</h1>
        <span className="text-2xs text-faint">by balance, later</span>
      </div>
      <div className="mt-3 flex gap-2 text-xs">
        <span className="rounded-full bg-fg px-3 py-1 font-semibold text-ink">Holders</span>
        <span className="rounded-full px-3 py-1 text-faint">Profit off</span>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2">
            <CatMark className="size-10" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-sm font-semibold">
                <span className="truncate">{wallet ? shortAddr(wallet.address) : 'You'}</span>
              </p>
              <p className="text-2xs text-cyan">Rank —</p>
            </div>
            <div className="text-right">
              <p className="text-2xs text-faint">CATHEX</p>
              <p className="num text-sm text-sell">—</p>
            </div>
          </div>
        </section>
        <section className="rounded-3xl border border-dashed border-line px-4 py-10 text-center lg:py-16">
          <p className="text-sm font-semibold">Daftar holder belum live</p>
          <p className="mt-2 text-xs text-muted">
            Papan ini disediakan untuk wallet yang memegang token CATHEX. Belum ada kontrak yang
            terindeks, jadi peringkat dan saldo dibiarkan kosong — bukan diisi data trader contoh.
          </p>
        </section>
      </div>
    </div>
  );
}
