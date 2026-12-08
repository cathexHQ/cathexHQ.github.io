import { useEffect, useState } from 'react';
import { Card } from '../../design-system/Card';
import { Button } from '../../design-system/Button';
import { NotStartedNotice } from '../DemoNotice';
import { CORE_MAINNET } from '../../blockchain/core-chain';
import { fetchNativeBalance, formatCoreAmount } from '../../blockchain/nativeBalance';
import type { PageContext } from './types';

type BalanceState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'loaded'; wei: bigint }
  | { status: 'error'; message: string };

export function PortfolioPage({ wallet }: PageContext) {
  const [balance, setBalance] = useState<BalanceState>({ status: 'idle' });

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
        if (!cancelled) {
          setBalance({
            status: 'error',
            message: err instanceof Error ? err.message : 'Gagal mengambil saldo.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [wallet]);

  if (!wallet) {
    return (
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Portofolio</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Sambungkan wallet dulu dari halaman Beranda untuk melihat portofolio kamu.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Portofolio</h1>
        <p className="mt-1 text-xs text-cathex-muted font-mono">{wallet.address}</p>
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-cathex-text">Saldo native {CORE_MAINNET.nativeCurrency.symbol}</h2>
        {balance.status === 'loading' && <p className="text-sm text-cathex-muted">Memuat saldo dari wallet…</p>}
        {balance.status === 'loaded' && (
          <p className="text-2xl font-semibold text-cathex-text">
            {formatCoreAmount(balance.wei)} <span className="text-sm text-cathex-muted">{CORE_MAINNET.nativeCurrency.symbol}</span>
          </p>
        )}
        {balance.status === 'error' && (
          <div className="space-y-2">
            <p className="text-sm text-red-400">{balance.message}</p>
            <Button
              variant="secondary"
              onClick={() => {
                setBalance({ status: 'loading' });
                fetchNativeBalance(wallet.provider, wallet.address)
                  .then((wei) => setBalance({ status: 'loaded', wei }))
                  .catch((err: unknown) =>
                    setBalance({ status: 'error', message: err instanceof Error ? err.message : 'Gagal mengambil saldo.' }),
                  );
              }}
            >
              Coba lagi
            </Button>
          </div>
        )}
        <p className="mt-2 text-xs text-cathex-muted">
          Diambil langsung dari wallet kamu lewat eth_getBalance — bukan data demo.
        </p>
      </Card>

      <NotStartedNotice>
        daftar saldo token (selain CORE native) belum tersedia karena belum ada sumber data
        token Core yang terverifikasi untuk dicocokkan dengan saldo on-chain kamu.
      </NotStartedNotice>
    </div>
  );
}
