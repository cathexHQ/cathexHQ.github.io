import { Button } from '../../design-system/Button';
import { Card } from '../../design-system/Card';
import { WalletPicker } from '../../wallet/WalletPicker';
import { CORE_MAINNET } from '../../blockchain/core-chain';
import type { PageContext } from './types';

export function HomePage({ wallet, onWalletConnected, navigate }: PageContext) {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-xl font-semibold text-cathex-text">
          CATHEX <span className="text-cathex-accent">V2</span>
        </h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Jelajahi, pantau, dan (segera) trading koin meme di Core Chain — satu wallet, satu
          jaringan, tanpa percampuran aset dari chain lain.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => navigate('discover')}>
            Jelajahi koin
          </Button>
          <Button variant="secondary" onClick={() => navigate('launchpad')}>
            Buat token
          </Button>
          <Button variant="secondary" onClick={() => navigate('trade')}>
            Lihat trading
          </Button>
        </div>
      </Card>

      {!wallet && <WalletPicker network={CORE_MAINNET} onConnected={onWalletConnected} />}

      {wallet && (
        <Card>
          <h2 className="text-sm font-semibold text-cathex-text">Wallet tersambung</h2>
          <p className="mt-1 text-sm text-cathex-muted">
            {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)} · {CORE_MAINNET.name}
          </p>
          <div className="mt-3">
            <Button variant="secondary" onClick={() => navigate('portfolio')}>
              Lihat portofolio
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-cathex-text">Yang sudah berfungsi nyata</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-cathex-muted">
          <li>Sambung wallet apa pun yang kompatibel EVM (MetaMask, OKX, Coinbase jadi pintasan).</li>
          <li>Pengecekan otomatis: wallet harus di Core Chain, atau diminta pindah/ditambahkan.</li>
          <li>Validasi token hanya untuk Core Chain — token dari chain lain ditolak otomatis.</li>
          <li>Saldo CORE native di halaman Portofolio, diambil langsung dari wallet kamu.</li>
        </ul>
        <p className="mt-3 text-xs text-cathex-muted">
          Trading sungguhan, data koin real-time, dan launchpad on-chain masih menunggu langkah
          verifikasi/audit lebih lanjut — lihat halaman{' '}
          <button className="underline" onClick={() => navigate('status')}>
            Status Modul
          </button>{' '}
          untuk rincian jujurnya.
        </p>
      </Card>
    </div>
  );
}
