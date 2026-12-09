import { Page } from '../Page';

/**
 * Support page, matching CATHEX V1's /support layout
 * (checkpoint/v1-source-extracted, src/routes/support.tsx). Links swap
 * StarKey/Supra docs for MetaMask/OKX/Coinbase and Core's own docs.
 */
const LINKS: Array<[string, string]> = [
  ['MetaMask', 'https://metamask.io/'],
  ['OKX Wallet', 'https://www.okx.com/web3'],
  ['Coinbase Wallet', 'https://www.coinbase.com/wallet'],
  ['Core docs', 'https://docs.coredao.org/'],
  ['Core explorer (scan.coredao.org)', 'https://scan.coredao.org'],
];

export function SupportPage() {
  return (
    <Page title="Support" note="CATHEX men-trading koin meme yang sudah ada di Core Chain. Launchpad adalah fitur terpisah, menunggu audit sebelum mainnet.">
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
        <li>Jangan pernah mengetik seed phrase atau private key di situs ini.</li>
        <li>Setiap swap harus disetujui di wallet kamu sendiri. Tombol hijau di sini bukan bukti transaksi selesai.</li>
        <li>Koin meme bisa kehilangan seluruh nilainya. Jumlah holder bukan rekomendasi.</li>
        <li>Harga, candle, dan reserve pool dibiarkan kosong sampai sumber data terverifikasi terhubung.</li>
      </ul>
      <ul className="mt-4 space-y-2">
        {LINKS.map(([label, href]) => (
          <li key={href}>
            <a className="text-sm text-buy" href={href} target="_blank" rel="noreferrer">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
