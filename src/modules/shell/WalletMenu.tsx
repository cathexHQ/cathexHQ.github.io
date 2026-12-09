import { useState } from 'react';
import { WalletPicker } from '../wallet/WalletPicker';
import { CORE_MAINNET } from '../blockchain/core-chain';
import { shortAddr } from '../../lib/format';
import type { ConnectedWallet } from '../wallet/connect';

/**
 * Header wallet control — a compact "Connect"/address button that opens
 * a dropdown with the full wallet list, matching CATHEX V1's header
 * pattern (checkpoint/v1-source-extracted, src/components/shell.tsx)
 * rather than an always-visible inline card.
 */
export function WalletMenu({
  wallet,
  onConnected,
}: {
  wallet: ConnectedWallet | null;
  onConnected: (wallet: ConnectedWallet) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="h-8 shrink-0 rounded-md bg-fg px-3 text-xs font-semibold text-ink"
      >
        {wallet ? shortAddr(wallet.address) : 'Connect'}
      </button>
      {open ? (
        <div className="absolute top-10 right-0 z-40 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-panel p-3 shadow-xl">
          {wallet ? (
            <div className="space-y-1 text-sm">
              <p className="text-2xs text-faint">Tersambung</p>
              <p className="num break-all text-xs text-fg">{wallet.address}</p>
              <p className="text-2xs text-faint">Chain id {wallet.chainId} · {CORE_MAINNET.name}</p>
            </div>
          ) : (
            <WalletPicker
              network={CORE_MAINNET}
              onConnected={(w) => {
                onConnected(w);
                setOpen(false);
              }}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
