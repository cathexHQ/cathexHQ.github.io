import { Button } from '../../design-system/Button';
import { Card } from '../../design-system/Card';
import { NotStartedNotice } from '../DemoNotice';
import { SUPPORTED_DEXES } from '../../dex-integrations/contracts';

export function TradePage() {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Trading</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          CATHEX akan membandingkan rute terbaik antara dua DEX di Core Chain berikut, bukan
          membangun DEX sendiri.
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {SUPPORTED_DEXES.map((dex) => (
          <Card key={dex.id}>
            <h2 className="text-sm font-semibold text-cathex-text">{dex.displayName}</h2>
            <dl className="mt-2 space-y-1 text-xs text-cathex-muted">
              <div>
                <dt className="inline text-cathex-text">Router: </dt>
                <dd className="inline font-mono">{dex.router}</dd>
              </div>
              <div>
                <dt className="inline text-cathex-text">Factory: </dt>
                <dd className="inline font-mono">{dex.factory}</dd>
              </div>
            </dl>
            <a
              href={dex.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-block text-xs text-cathex-accent underline"
            >
              Sumber verifikasi alamat kontrak
            </a>
          </Card>
        ))}
      </div>

      <NotStartedNotice>
        mesin quote dan eksekusi swap belum dibangun. Alamat router/factory di atas sudah
        diverifikasi dari dokumentasi resmi masing-masing DEX dan disilang-cek lewat DefiLlama,
        tapi belum dicek bytecode on-chain (jaringan sandbox ini tidak bisa mengakses RPC Core
        secara langsung). Tombol trading sengaja dinonaktifkan sampai semua syarat di bawah
        terpenuhi — tidak ada angka quote yang dikarang di halaman ini.
      </NotStartedNotice>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-cathex-text">Syarat sebelum trading aktif</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-cathex-muted">
          <li>Verifikasi bytecode on-chain untuk setiap alamat router/factory (eth_getCode).</li>
          <li>ABI resmi untuk masing-masing router, bukan tebakan.</li>
          <li>Mesin pembanding rute (quote comparison) + verifikasi transaksi sebelum wallet menandatangani.</li>
          <li>Verifikasi hasil transaksi dari chain, bukan cuma status sukses dari frontend.</li>
          <li>Sumber data token Core yang terverifikasi (lihat halaman Jelajahi).</li>
        </ul>
        <div className="mt-3">
          <Button variant="secondary" disabled>
            Trading belum aktif
          </Button>
        </div>
      </Card>
    </div>
  );
}
