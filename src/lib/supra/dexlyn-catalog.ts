import { isNativeCoin } from "@/lib/supra/contracts";
import { padAsset } from "@/lib/supra/dexlyn-logos";

/** Dexlyn's public Next action that returns the swap token catalog. */
const DEXLYN_TOKEN_ACTION = "40da3b20cc7ca0332a3fe8e7a53835824df3483f1d";

export type DexlynListed = {
  name: string;
  symbol: string;
  coinType: string | null;
  fa: string;
  decimals: number;
  logoUrl: string | null;
  usd: number | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function logoOf(value: unknown) {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url.startsWith("https://")) return null;
  if (url.includes("IMAGE_NOT_FOUND") || url.includes("testnet-cdn.dexlyn.com") || /\/2\.png(?:$|\?)/.test(url)) return null;
  return url;
}

/** SUPRA per token, using Dexlyn's own USD marks so the ratio stays on one source. */
export function dexlynSpot(usd: number | null, supraUsd: number | null) {
  if (usd == null || supraUsd == null || usd <= 0 || supraUsd <= 0) return null;
  const spot = usd / supraUsd;
  if (!Number.isFinite(spot) || spot <= 0) return null;
  if (spot < 1e-8) return "< 0.00000001";
  return spot.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}

export function isDexlynNative(row: Pick<DexlynListed, "coinType" | "fa" | "symbol">) {
  if (isNativeCoin(row.coinType)) return true;
  return row.symbol.toUpperCase() === "SUPRA" && row.fa.endsWith("a") && /^0x0+a$/.test(row.fa);
}

/** Every token Dexlyn currently publishes for its swap UI. */
export async function fetchDexlynCatalog(): Promise<DexlynListed[]> {
  const response = await fetch("https://app.dexlyn.com/", {
    method: "POST",
    headers: {
      accept: "text/x-component",
      "content-type": "text/plain;charset=UTF-8",
      "next-action": DEXLYN_TOKEN_ACTION,
      "user-agent": "Mozilla/5.0",
    },
    body: JSON.stringify([{ filter: [] }]),
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Dexlyn token list HTTP ${response.status}`);
  const text = await response.text();
  const idx = text.indexOf('{"code"');
  if (idx < 0) throw new Error("Dexlyn token list was empty.");
  const payload = asRecord(JSON.parse(text.slice(idx).split("\n")[0] ?? ""));
  const data = payload ? asRecord(payload.data) : null;
  const rows = data && Array.isArray(data.data) ? data.data : [];
  const out: DexlynListed[] = [];
  const seen = new Set<string>();
  for (const item of rows) {
    const row = asRecord(item);
    if (!row) continue;
    const fa = padAsset(typeof row.faAddress === "string" ? row.faAddress : null);
    const symbol = typeof row.brandSortName === "string" ? row.brandSortName.trim() : "";
    const name = typeof row.brand === "string" ? row.brand.trim() : "";
    if (!fa || !symbol || !name) continue;
    if (seen.has(fa)) continue;
    seen.add(fa);
    const path = typeof row.tokenPath === "string" && row.tokenPath.includes("::") ? row.tokenPath : null;
    const decimals = typeof row.decimals === "number" && row.decimals >= 0 && row.decimals <= 18 ? row.decimals : 8;
    const usd = typeof row.tokenPriceInUsd === "string" || typeof row.tokenPriceInUsd === "number" ? Number(row.tokenPriceInUsd) : NaN;
    out.push({
      name,
      symbol,
      coinType: path,
      fa,
      decimals,
      logoUrl: logoOf(row.brandImage),
      usd: Number.isFinite(usd) && usd > 0 ? usd : null,
    });
  }
  return out;
}
