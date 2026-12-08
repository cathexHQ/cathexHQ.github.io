import { Card } from '../../design-system/Card';
import { NotStartedNotice } from '../DemoNotice';

export function DiscoverPage() {
  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Jelajahi koin meme di Core</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Semua token yang tampil di sini nantinya wajib lolos validator Core-only (
          <code className="text-cathex-accent">validateCoreToken</code>) sebelum ditampilkan —
          token dari chain lain otomatis ditolak, bukan disaring manual.
        </p>
      </Card>

      <NotStartedNotice>
        belum ada sumber data token real-time yang terhubung. Tim sudah meriset beberapa
        kandidat (CoinGecko on-chain API, CoinMarketCap DexScan, DappRadar) — lihat{' '}
        <code>src/modules/token-discovery/README.md</code> di repo untuk detail dan status
        masing-masing. Daftar koin tidak ditampilkan dengan data karangan supaya tidak ada yang
        salah kira ini data pasar asli.
      </NotStartedNotice>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-cathex-text">Yang perlu terjadi dulu</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-cathex-muted">
          <li>Pilih dan verifikasi satu sumber data token Core Chain yang real (butuh keputusan pemilik produk).</li>
          <li>Pastikan setiap respons sumber data tetap difilter lewat validator Core-only yang sudah ada.</li>
          <li>Baru setelah itu halaman ini menampilkan daftar token sungguhan.</li>
        </ol>
      </Card>
    </div>
  );
}
