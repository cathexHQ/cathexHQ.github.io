import { useEffect, useMemo, useState } from 'react';
import { Button } from '../design-system/Button';
import { discoverEip6963Providers, getLegacyInjectedProvider, type EIP6963ProviderDetail } from './discovery';
import { matchRecommendedWallet, RECOMMENDED_WALLETS, type RecommendedWallet } from './recommended';
import { connectWallet, UserRejectedError, type ConnectedWallet } from './connect';
import type { CoreNetworkConfig } from '../blockchain/core-chain';

interface WalletPickerProps {
  /** Which Core network to connect to — defaults to mainnet. Pass CORE_TESTNET2 for local/dev use. */
  network: CoreNetworkConfig;
  onConnected: (wallet: ConnectedWallet) => void;
}

type ConnectState = { status: 'idle' } | { status: 'connecting'; id: string } | { status: 'error'; message: string };

/**
 * Lets the user connect ANY installed EIP-6963/EIP-1193 wallet, with
 * MetaMask, OKX Wallet, and Coinbase Wallet called out as shortcuts —
 * never as the only choice. See recommended.ts for why rdns matching
 * here is cosmetic, and connect.ts for the actual connect + chain-check
 * flow (this component never talks to `window.ethereum` directly).
 *
 * No Card/border wrapper of its own — it's meant to be embedded inside
 * a container that already provides one (WalletMenu's dropdown panel).
 */
export function WalletPicker({ network, onConnected }: WalletPickerProps) {
  const [detected, setDetected] = useState<EIP6963ProviderDetail[]>([]);
  const [state, setState] = useState<ConnectState>({ status: 'idle' });

  useEffect(() => {
    return discoverEip6963Providers(window, (detail) => {
      setDetected((prev) => (prev.some((d) => d.info.rdns === detail.info.rdns) ? prev : [...prev, detail]));
    });
  }, []);

  const matchedByRecommended = useMemo(() => {
    const map = new Map<RecommendedWallet['id'], EIP6963ProviderDetail>();
    for (const detail of detected) {
      const match = matchRecommendedWallet(detail.info.rdns);
      if (match) map.set(match.id, detail);
    }
    return map;
  }, [detected]);

  const otherWallets = useMemo(
    () => detected.filter((d) => !matchRecommendedWallet(d.info.rdns)),
    [detected],
  );

  const legacyProvider = detected.length === 0 ? getLegacyInjectedProvider(window as unknown as { ethereum?: EIP6963ProviderDetail['provider'] }) : null;

  async function handleConnect(id: string, provider: EIP6963ProviderDetail['provider']) {
    setState({ status: 'connecting', id });
    try {
      const wallet = await connectWallet(provider, network);
      setState({ status: 'idle' });
      onConnected(wallet);
    } catch (err) {
      const message =
        err instanceof UserRejectedError ? 'Dibatalkan di wallet.' : err instanceof Error ? err.message : 'Gagal menyambungkan wallet.';
      setState({ status: 'error', message });
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-fg">Hubungkan wallet</h2>
      <p className="mb-3 text-2xs text-faint">
        CATHEX tidak pernah meminta seed phrase atau private key. Semua wallet EVM yang
        kompatibel dengan {network.name} bisa dipakai — tidak dibatasi ke satu wallet saja.
      </p>

      <ul className="space-y-1.5">
        {RECOMMENDED_WALLETS.map((w) => {
          const match = matchedByRecommended.get(w.id);
          const connecting = state.status === 'connecting' && state.id === w.id;
          return (
            <li key={w.id} className="flex items-center justify-between gap-3 rounded-md bg-bg/60 px-3 py-2">
              <span className="text-sm text-fg">{w.displayName}</span>
              {match ? (
                <Button
                  variant="primary"
                  disabled={connecting}
                  onClick={() => handleConnect(w.id, match.provider)}
                >
                  {connecting ? 'Menghubungkan…' : 'Hubungkan'}
                </Button>
              ) : (
                <a href={w.installUrl} target="_blank" rel="noreferrer noopener">
                  <Button variant="secondary">Pasang</Button>
                </a>
              )}
            </li>
          );
        })}

        {otherWallets.map((detail) => {
          const connecting = state.status === 'connecting' && state.id === detail.info.rdns;
          return (
            <li
              key={detail.info.rdns}
              className="flex items-center justify-between gap-3 rounded-md bg-bg/60 px-3 py-2"
            >
              <span className="text-sm text-fg">{detail.info.name}</span>
              <Button
                variant="primary"
                disabled={connecting}
                onClick={() => handleConnect(detail.info.rdns, detail.provider)}
              >
                {connecting ? 'Menghubungkan…' : 'Hubungkan'}
              </Button>
            </li>
          );
        })}

        {legacyProvider && (
          <li className="flex items-center justify-between gap-3 rounded-md bg-bg/60 px-3 py-2">
            <span className="text-sm text-fg">Wallet terpasang (browser)</span>
            <Button
              variant="primary"
              disabled={state.status === 'connecting'}
              onClick={() => handleConnect('legacy', legacyProvider)}
            >
              Hubungkan
            </Button>
          </li>
        )}
      </ul>

      {state.status === 'error' && <p className="mt-3 text-2xs text-sell">{state.message}</p>}
    </div>
  );
}
