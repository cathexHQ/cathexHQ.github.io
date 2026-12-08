import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../design-system/Button';
import { Card } from '../../design-system/Card';
import { NotStartedNotice } from '../DemoNotice';
import type { PageContext } from './types';

/**
 * Launchpad: token-creation form UI.
 *
 * Field/flow structure (identity -> trading mechanics & tax -> launch
 * settings -> live preview -> review) is modeled on the general pattern
 * used by bonding-curve launchpads on Core Chain (reviewed 2026-12-07
 * at the user's request: https://www.memeko.fun/create/, itself a
 * Core-chain launchpad whose tokens graduate to ArcherSwap — which also
 * independently corroborates ArcherSwap as a real, active Core DEX,
 * alongside the docs+DefiLlama verification in dex-integrations/).
 * Copy, branding, exact numbers, and the specific allocation presets
 * below are CATHEX's own — nothing here reproduces that or any other
 * site's text, name, or design.
 *
 * IMPORTANT: this is a FORM ONLY. It builds no transaction and deploys
 * no contract. CATHEX's own bonding-curve contract does not exist yet,
 * and per the project's hard gate, nothing launches on mainnet before
 * that contract is built, tested on Core Testnet2, and passes an
 * independent security audit.
 */

const SUPPLY_TOTAL = 1_000_000_000;

type PresetId = 'standard' | 'community' | 'deflationary' | 'creator-backed' | 'custom';

interface Allocation {
  creator: number;
  buybackBurn: number;
  holderDividends: number;
  liquidityPool: number;
}

const PRESETS: Record<Exclude<PresetId, 'custom'>, { label: string; allocation: Allocation }> = {
  standard: {
    label: 'Standar (seimbang)',
    allocation: { creator: 25, buybackBurn: 25, holderDividends: 25, liquidityPool: 25 },
  },
  community: {
    label: 'Fokus Komunitas',
    allocation: { creator: 20, buybackBurn: 15, holderDividends: 50, liquidityPool: 15 },
  },
  deflationary: {
    label: 'Deflasi',
    allocation: { creator: 20, buybackBurn: 50, holderDividends: 15, liquidityPool: 15 },
  },
  'creator-backed': {
    label: 'Didukung Kreator',
    allocation: { creator: 40, buybackBurn: 20, holderDividends: 20, liquidityPool: 20 },
  },
};

function allocationTotal(a: Allocation): number {
  return a.creator + a.buybackBurn + a.holderDividends + a.liquidityPool;
}

export function LaunchpadPage({ wallet }: PageContext) {
  // 01 — Identitas token
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [ticker, setTicker] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [twitter, setTwitter] = useState('');
  const [telegram, setTelegram] = useState('');

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // 02 — Mekanisme trading & pajak
  const [initialMarketCap, setInitialMarketCap] = useState(10_000);
  const [graduationMarketCap, setGraduationMarketCap] = useState(300_000);
  const [buyTax, setBuyTax] = useState(3);
  const [sellTax, setSellTax] = useState(3);
  const [preset, setPreset] = useState<PresetId>('standard');
  const [allocation, setAllocation] = useState<Allocation>(PRESETS.standard.allocation);

  function applyPreset(id: PresetId) {
    setPreset(id);
    if (id !== 'custom') {
      setAllocation(PRESETS[id].allocation);
    }
  }

  function updateAllocation(field: keyof Allocation, value: number) {
    setPreset('custom');
    setAllocation((prev) => ({ ...prev, [field]: value }));
  }

  const total = useMemo(() => allocationTotal(allocation), [allocation]);
  const allocationBalanced = total === 100;

  // 03 — Pengaturan peluncuran
  const [devBuyCore, setDevBuyCore] = useState(0);
  const [payoutWallet, setPayoutWallet] = useState('');

  const onCurveSupply = Math.round(SUPPLY_TOTAL * 0.7597);
  const pooledAtGraduation = SUPPLY_TOTAL - onCurveSupply;

  const missingRequired: string[] = [];
  if (!imageFile) missingRequired.push('gambar token');
  if (!name.trim()) missingRequired.push('nama token');
  if (!ticker.trim()) missingRequired.push('ticker');
  if (!payoutWallet.trim() && !wallet) missingRequired.push('wallet penerima dana kreator');

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-lg font-semibold text-cathex-text">Launchpad — Buat Token</h1>
        <p className="mt-1 text-sm text-cathex-muted">
          Peluncuran fair-launch berbasis bonding curve di Core Chain. Token lulus (graduasi) ke
          ArcherSwap setelah mencapai kapitalisasi pasar target.
        </p>
      </Card>

      <NotStartedNotice>
        ini adalah pratinjau formulir dan alur saja. Kontrak bonding curve CATHEX sendiri belum
        dibangun, dan sesuai aturan proyek, tidak ada peluncuran mainnet sebelum kontrak itu
        diuji di Core Testnet2 dan lulus audit keamanan independen. Mengisi dan mengirim
        formulir ini tidak membuat transaksi apa pun di blockchain.
      </NotStartedNotice>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {/* 01 Identitas */}
          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">01 · Identitas token</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-[96px_1fr]">
              <label className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-lg border border-dashed border-cathex-muted/40 bg-cathex-bg/40 text-center text-xs text-cathex-muted">
                {imagePreviewUrl ? (
                  <img src={imagePreviewUrl} alt="Pratinjau token" className="h-full w-full rounded-lg object-cover" />
                ) : (
                  'Unggah gambar'
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <div className="space-y-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama token"
                  className="w-full rounded-lg bg-cathex-bg/60 px-3 py-2 text-sm text-cathex-text outline-none"
                />
                <input
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().slice(0, 12))}
                  placeholder="Ticker (mis. CTX)"
                  className="w-full rounded-lg bg-cathex-bg/60 px-3 py-2 text-sm text-cathex-text outline-none"
                />
              </div>
            </div>
            <div className="mt-3">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
                placeholder="Deskripsi (opsional)"
                rows={3}
                className="w-full rounded-lg bg-cathex-bg/60 px-3 py-2 text-sm text-cathex-text outline-none"
              />
              <p className="mt-1 text-right text-xs text-cathex-muted">{description.length}/1000</p>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Website (opsional)"
                className="rounded-lg bg-cathex-bg/60 px-3 py-2 text-xs text-cathex-text outline-none"
              />
              <input
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                placeholder="X / Twitter (opsional)"
                className="rounded-lg bg-cathex-bg/60 px-3 py-2 text-xs text-cathex-text outline-none"
              />
              <input
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="Telegram (opsional)"
                className="rounded-lg bg-cathex-bg/60 px-3 py-2 text-xs text-cathex-text outline-none"
              />
            </div>
          </Card>

          {/* 02 Mekanisme trading & pajak */}
          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">02 · Mekanisme trading &amp; pajak</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="flex justify-between text-xs text-cathex-muted">
                  <span>Kapitalisasi pasar awal</span>
                  <span>{initialMarketCap.toLocaleString('id-ID')} CORE</span>
                </label>
                <input
                  type="range"
                  min={10_000}
                  max={50_000}
                  step={1_000}
                  value={initialMarketCap}
                  onChange={(e) => setInitialMarketCap(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="flex justify-between text-xs text-cathex-muted">
                  <span>Target graduasi otomatis ke ArcherSwap</span>
                  <span>{graduationMarketCap.toLocaleString('id-ID')} CORE</span>
                </label>
                <input
                  type="range"
                  min={100_000}
                  max={2_000_000}
                  step={10_000}
                  value={graduationMarketCap}
                  onChange={(e) => setGraduationMarketCap(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex justify-between text-xs text-cathex-muted">
                    <span>Pajak beli</span>
                    <span>{buyTax}%</span>
                  </label>
                  <input type="range" min={0} max={10} step={0.5} value={buyTax} onChange={(e) => setBuyTax(Number(e.target.value))} className="w-full" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-cathex-muted">
                    <span>Pajak jual</span>
                    <span>{sellTax}%</span>
                  </label>
                  <input type="range" min={0} max={10} step={0.5} value={sellTax} onChange={(e) => setSellTax(Number(e.target.value))} className="w-full" />
                </div>
              </div>
              <p className="text-xs text-cathex-muted">
                Pengaturan pajak terkunci begitu token diluncurkan. Biaya protokol CATHEX terpisah
                berlaku selama fase pre-market (besarannya akan diumumkan sebelum peluncuran aktif).
              </p>
            </div>
          </Card>

          {/* Allocation */}
          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">Distribusi pajak</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(PRESETS) as Array<Exclude<PresetId, 'custom'>>).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={`rounded-full px-3 py-1 text-xs ${
                    preset === id ? 'bg-cathex-accent text-cathex-bg' : 'bg-cathex-bg/60 text-cathex-muted'
                  }`}
                >
                  {PRESETS[id].label}
                </button>
              ))}
              <span className={`rounded-full px-3 py-1 text-xs ${preset === 'custom' ? 'bg-cathex-accent text-cathex-bg' : 'bg-cathex-bg/60 text-cathex-muted'}`}>
                Kustom
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {(
                [
                  ['creator', 'Dana kreator (bisa diklaim dalam CORE)'],
                  ['buybackBurn', 'Buyback & burn'],
                  ['holderDividends', 'Dividen pemegang (CORE real-time)'],
                  ['liquidityPool', 'Liquidity pool (likuiditas graduasi)'],
                ] as Array<[keyof Allocation, string]>
              ).map(([field, label]) => (
                <div key={field} className="flex items-center gap-3">
                  <span className="w-48 shrink-0 text-xs text-cathex-muted">{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={allocation[field]}
                    onChange={(e) => updateAllocation(field, Number(e.target.value))}
                    className="w-20 rounded-lg bg-cathex-bg/60 px-2 py-1 text-sm text-cathex-text outline-none"
                  />
                  <span className="text-xs text-cathex-muted">%</span>
                </div>
              ))}
            </div>
            <p className={`mt-2 text-xs ${allocationBalanced ? 'text-emerald-400' : 'text-red-400'}`}>
              Total: {total}% — {allocationBalanced ? 'Alokasi seimbang' : 'Alokasi harus berjumlah 100%'}
            </p>
          </Card>

          {/* 03 Launch settings */}
          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">03 · Pengaturan peluncuran</h2>
            <p className="mt-2 text-xs text-cathex-muted">
              Total supply {SUPPLY_TOTAL.toLocaleString('id-ID')} token — sekitar{' '}
              {onCurveSupply.toLocaleString('id-ID')} ({((onCurveSupply / SUPPLY_TOTAL) * 100).toFixed(2)}%) di
              bonding curve, sisanya {pooledAtGraduation.toLocaleString('id-ID')} dipasangkan ke pool
              ArcherSwap saat graduasi.
            </p>
            <div className="mt-3">
              <label className="flex justify-between text-xs text-cathex-muted">
                <span>Dev buy (opsional)</span>
                <span>{devBuyCore} CORE</span>
              </label>
              <input type="range" min={0} max={50} step={1} value={devBuyCore} onChange={(e) => setDevBuyCore(Number(e.target.value))} className="w-full" />
              <p className="mt-1 text-xs text-cathex-muted">
                Batas maksimum sebenarnya akan dihitung otomatis dari persentase supply begitu
                kontrak bonding curve sudah diaudit dan aktif.
              </p>
            </div>
            <div className="mt-3">
              <label className="text-xs text-cathex-muted">Wallet penerima dana kreator</label>
              <div className="mt-1 flex gap-2">
                <input
                  value={payoutWallet}
                  onChange={(e) => setPayoutWallet(e.target.value)}
                  placeholder="0x…"
                  className="w-full rounded-lg bg-cathex-bg/60 px-3 py-2 text-xs font-mono text-cathex-text outline-none"
                />
                {wallet && (
                  <Button variant="secondary" onClick={() => setPayoutWallet(wallet.address)}>
                    Pakai wallet
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <div className="space-y-3">
          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">Pratinjau</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cathex-bg/60">
                {imagePreviewUrl && <img src={imagePreviewUrl} alt="" className="h-full w-full object-cover" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-cathex-text">{name || 'Nama token'}</p>
                <p className="text-xs text-cathex-muted">{ticker || 'TICKER'}</p>
              </div>
            </div>
            {description && <p className="mt-2 text-xs text-cathex-muted">{description}</p>}
            <div className="mt-3 inline-block rounded-full bg-cathex-bg/60 px-2 py-1 text-xs text-cathex-accent">
              Pre-market · Bonding curve
            </div>
            <dl className="mt-3 space-y-1 text-xs text-cathex-muted">
              <div className="flex justify-between"><dt>Market cap awal</dt><dd>{initialMarketCap.toLocaleString('id-ID')} CORE</dd></div>
              <div className="flex justify-between"><dt>Target graduasi</dt><dd>{graduationMarketCap.toLocaleString('id-ID')} CORE</dd></div>
              <div className="flex justify-between"><dt>Pajak beli/jual</dt><dd>{buyTax}% / {sellTax}%</dd></div>
              <div className="flex justify-between"><dt>Jaringan</dt><dd>Core Chain</dd></div>
            </dl>
            {(website || twitter || telegram) && (
              <div className="mt-3 flex gap-2 text-xs text-cathex-accent">
                {website && <span>Website</span>}
                {twitter && <span>X</span>}
                {telegram && <span>Telegram</span>}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-cathex-text">Apa yang terjadi saat lulus audit &amp; aktif</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-cathex-muted">
              <li>Satu transaksi peluncuran di Core Chain.</li>
              <li>Dev buy opsional dieksekusi di transaksi yang sama.</li>
              <li>100% token LP graduasi dibakar (burned), bukan dipegang tim.</li>
            </ul>
          </Card>

          {missingRequired.length > 0 && (
            <p className="text-xs text-red-400">Masih kosong: {missingRequired.join(', ')}.</p>
          )}
          <Button variant="primary" disabled className="w-full">
            Peluncuran mainnet terkunci — menunggu audit keamanan
          </Button>
        </div>
      </div>
    </div>
  );
}
