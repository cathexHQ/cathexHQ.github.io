import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { CatMark, TokenMark } from '../../design-system/TokenMark';
import { fetchNativeBalance, formatCoreAmount } from '../../blockchain/nativeBalance';
import { shortAddr } from '../../../lib/format';
import type { PageContext } from './types';

/**
 * Wallet page ("Portfolio" route, "Wallet" tab) — matches CATHEX V1's
 * /portfolio page (checkpoint/v1-source-extracted, src/routes/portfolio.tsx),
 * which combines a profile header with the balance view (V1 has no
 * separate "profile" page — this IS it). Avatar/bio/followers are shown
 * in the same layout positions as V1 but honestly inert: no social
 * backend exists yet. The native CORE balance is real, live data (see
 * blockchain/nativeBalance.ts) — not demo.
 */

type BalanceState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'loaded'; wei: bigint }
  | { status: 'error'; message: string };

export function PortfolioPage({ wallet, navigate }: PageContext) {
  const [balance, setBalance] = useState<BalanceState>({ status: 'idle' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!wallet) {
      setBalance({ status: 'idle' });
      return;
    }
    let cancelled = false;
    setBalance({ status: 'loading' });
    fetchNativeBalance(wallet.provider, wallet.address)
      .then((wei) => {
        if (!cancelled) setBalance({ status: 'loaded', wei });
      })
      .catch((err: unknown) => {
        if (!cancelled) setBalance({ status: 'error', message: err instanceof Error ? err.message : 'Gagal mengambil saldo.' });
      });
    return () => {
      cancelled = true;
    };
  }, [wallet]);

  async function copyAddress() {
    if (!wallet) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="scroll mx-auto h-full min-h-0 w-full max-w-3xl overflow-y-auto">
      <aside className="border-b border-line p-4">
        <div className="mx-auto block w-fit">
          <CatMark className="size-24" />
        </div>
        <div className="mt-3 flex items-center justify-center gap-1">
          <h1 className="truncate text-lg font-semibold">{wallet ? shortAddr(wallet.address) : 'CATHEX'}</h1>
        </div>
        <p className="mt-2 text-center text-xs text-muted">Wallet Core Chain</p>
        <p className="mt-3 text-center text-xs text-muted">
          <span className="font-semibold text-fg">0</span> Followers
          <span className="ml-3 font-semibold text-fg">0</span> Following
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" disabled title="Profil sosial belum tersedia — belum ada backend" className="h-9 rounded-md border border-line text-xs text-faint opacity-50">
            Edit profil
          </button>
          <button
            type="button"
            onClick={() => (wallet ? copyAddress() : navigate('home'))}
            className="h-9 rounded-md bg-fg text-xs font-semibold text-ink"
          >
            {wallet ? (copied ? 'Tersalin' : 'Deposit') : 'Hubungkan wallet'}
          </button>
        </div>
        <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-faint">CORE</dt>
            <dd className="num">{balance.status === 'loaded' ? formatCoreAmount(balance.wei) : '—'}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-faint">Leaderboard</dt>
            <dd className="text-faint">Belum dipublikasikan</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-faint">Rewards</dt>
            <dd className="text-faint">Belum ada di chain ini</dd>
          </div>
        </dl>
        {wallet ? (
          <button type="button" onClick={() => void copyAddress()} className="num mt-3 w-full break-all text-left text-2xs text-faint">
            {copied ? 'Tersalin' : wallet.address}
          </button>
        ) : null}
        {wallet ? (
          <div className="mt-3 rounded-md border border-line p-3">
            <p className="text-xs font-semibold text-fg">Deposit CORE</p>
            <p className="mt-1 text-2xs text-muted">Kirim CORE di jaringan Core mainnet. CATHEX tidak memegang dananya.</p>
            <button type="button" onClick={() => void copyAddress()} className="mt-2 h-8 rounded-md bg-buy px-3 text-xs font-semibold text-ink">
              {copied ? 'Tersalin' : 'Salin alamat'}
            </button>
          </div>
        ) : null}
      </aside>

      <div className="min-w-0 px-4 py-4">
        <p className="text-xs text-faint">Nilai portofolio</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="num text-3xl font-bold">—</p>
            <p className="num mt-1 text-xs text-faint">
              <span className="text-muted">
                {!wallet
                  ? 'Sambungkan wallet'
                  : balance.status === 'loaded'
                    ? `Saldo ${formatCoreAmount(balance.wei)} CORE`
                    : balance.status === 'loading'
                      ? 'Memuat saldo…'
                      : balance.status === 'error'
                        ? balance.message
                        : ''}
              </span>
            </p>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          Nilai USD belum tersedia — belum ada sumber harga CORE/USD terverifikasi, jadi ditampilkan
          kosong, bukan angka karangan.
        </p>
        <p className="mt-2 text-2xs text-faint">
          Saldo CORE diambil langsung dari wallet kamu (eth_getBalance), bukan data contoh.
        </p>

        <div className="mt-4 flex gap-4 border-b border-line text-sm">
          <span className="border-b-2 border-fg pb-2 font-semibold text-fg">Holdings</span>
        </div>
        <ul className="mt-2">
          {wallet && balance.status === 'loaded' ? (
            <li className="flex items-center gap-2 border-b border-line py-2">
              <TokenMark symbol="CORE" className="!size-8 !rounded-md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-fg">Core (native)</span>
                <span className={cn('num block truncate text-2xs text-faint')}>{formatCoreAmount(balance.wei)} CORE</span>
              </span>
            </li>
          ) : null}
          {!wallet ? <li className="py-4 text-sm text-muted">Sambungkan wallet untuk membaca portofolio ini.</li> : null}
          {wallet && balance.status !== 'loaded' ? (
            <li className="py-4 text-sm text-muted">{balance.status === 'error' ? balance.message : 'Memuat saldo…'}</li>
          ) : null}
        </ul>
        <p className="mt-3 text-xs text-faint">
          Saldo token Core selain CORE native belum ditampilkan — belum ada sumber data token
          terverifikasi untuk dicocokkan dengan saldo on-chain kamu.
        </p>
        {wallet ? (
          <button type="button" onClick={() => void copyAddress()} className="mt-4 text-xs text-faint xl:hidden">
            <Copy className="inline size-3" /> {copied ? 'Tersalin' : shortAddr(wallet.address)}
          </button>
        ) : null}
      </div>
    </div>
  );
}
