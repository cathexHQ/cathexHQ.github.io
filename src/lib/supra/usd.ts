/** Live SUPRA/USD. The Supra oracle is first. No price is invented if every source fails. */
import { supraMainnet } from "./contracts.ts";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function positive(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 && n < 10 ? n : null;
}

function scaled(raw: string, decimals: number) {
  if (!/^\d+$/.test(raw) || decimals < 0 || decimals > 18) return null;
  const unit = 10n ** BigInt(decimals);
  const value = BigInt(raw);
  const scaled = (value * 1_000_000_000_000n) / unit;
  return positive(Number(scaled) / 1e12);
}

async function readJson(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) return null;
  return response.json();
}

async function readOracle() {
  const oracle = supraMainnet.oracle;
  const response = await fetch(`${supraMainnet.rpc}/rpc/v1/view`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0",
    },
    body: JSON.stringify({
      function: `${oracle.package}::${oracle.module}::get_price`,
      type_arguments: [],
      arguments: [oracle.supraUsdtPair],
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) return null;
  const body = asRecord(await response.json());
  const result = body && Array.isArray(body.result) ? body.result : null;
  if (!result || result.length < 3) return null;
  const raw = typeof result[0] === "string" || typeof result[0] === "number" ? String(result[0]) : "";
  const decimals = Number(result[1]);
  const timestamp = Number(result[2]);
  if (!Number.isInteger(decimals) || !Number.isFinite(timestamp)) return null;
  const age = Date.now() - timestamp;
  if (age > oracle.maxAgeMs || age < -120_000) return null;
  return scaled(raw, decimals);
}

const sources: Array<() => Promise<number | null>> = [
  readOracle,
  async () => {
    const body = asRecord(await readJson("https://api.coingecko.com/api/v3/simple/price?ids=supra&vs_currencies=usd"));
    return positive(asRecord(body?.supra)?.usd);
  },
  async () => {
    const body = asRecord(await readJson("https://api.coinpaprika.com/v1/tickers/supra-supra"));
    const quotes = asRecord(body?.quotes);
    return positive(asRecord(quotes?.USD)?.price);
  },
  async () => {
    const body = asRecord(await readJson("https://coins.llama.fi/prices/current/coingecko:supra"));
    const coins = asRecord(body?.coins);
    return positive(asRecord(coins?.["coingecko:supra"])?.price);
  },
];

const TTL = 60_000;
let cache: { at: number; usd: number } | null = null;

export async function readSupraUsd() {
  if (cache && Date.now() - cache.at < TTL) return cache.usd;
  for (const source of sources) {
    try {
      const usd = await source();
      if (usd) {
        cache = { at: Date.now(), usd };
        return usd;
      }
    } catch {
      /* try the next quote */
    }
  }
  return cache?.usd ?? null;
}
