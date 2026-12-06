import { createServerFn } from "@tanstack/react-start";
import { supraMainnet } from "@/lib/supra/contracts";
import { fetchDexlynCatalog, isDexlynNative, type DexlynListed } from "@/lib/supra/dexlyn-catalog";
import { padAsset } from "@/lib/supra/dexlyn-logos";

const SUPRAGE = "https://www.suprage.app/api/market/tokens";

export type MarketCategory = "meme" | "bridged" | "other";

export type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  logoUrl: string | null;
  marketCap: number | null;
  swaps: number | null;
  category: MarketCategory;
  twitter: string | null;
  telegram: string | null;
  website: string | null;
  coinType: string | null;
  fa: string | null;
};

/** Buy history Suprage indexed for one wallet and one coin. Incomplete history must not be shown as profit. */
export type CoinCost = {
  complete: boolean;
  costBasisUsd: number;
  positionTokens: number;
  realizedUsd: number;
  buys: number;
  sells: number;
};

type Social = {
  twitter: string | null;
  telegram: string | null;
  website: string | null;
};

const emptySocial: Social = { twitter: null, telegram: null, website: null };

let boardCache: { at: number; coins: MarketCoin[] } | null = null;
const costCache = new Map<string, { at: number; cost: CoinCost | null }>();

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function finite(value: unknown) {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
}

function httpUrl(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function logoOf(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  if (value.startsWith("/api/img")) {
    try {
      const inner = new URL(value, "https://www.suprage.app").searchParams.get("u");
      return httpUrl(inner);
    } catch {
      return null;
    }
  }
  return httpUrl(value);
}

function indexAtmos(payload: unknown) {
  const byFa = new Map<string, Social>();
  const byCoin = new Map<string, Social>();
  if (!Array.isArray(payload)) return { byFa, byCoin };
  for (const item of payload) {
    const row = asRecord(item);
    if (!row) continue;
    const social: Social = {
      twitter: httpUrl(row.twitterUrl),
      telegram: httpUrl(row.telegramUrl),
      website: httpUrl(row.projectUrl),
    };
    if (!social.twitter && !social.telegram && !social.website) continue;
    const fa = padAsset(typeof row.faAddress === "string" ? row.faAddress : null);
    if (fa) byFa.set(fa, social);
    if (typeof row.coinAddress === "string" && row.coinAddress.includes("::")) {
      byCoin.set(row.coinAddress.toLowerCase(), social);
    }
  }
  return { byFa, byCoin };
}

function mapCoin(
  value: unknown,
  socials: { byFa: Map<string, Social>; byCoin: Map<string, Social> },
): MarketCoin | null {
  const row = asRecord(value);
  if (!row || typeof row.symbol !== "string" || typeof row.name !== "string") return null;
  const fa = padAsset(typeof row.address === "string" ? row.address : null);
  const coinType = typeof row.coinAddress === "string" && row.coinAddress.includes("::") ? row.coinAddress : null;
  const id = fa ?? coinType;
  if (!id) return null;
  const tags = Array.isArray(row.tags) ? row.tags.map((tag) => String(tag)) : [];
  const category: MarketCategory = tags.includes("Bridged") ? "bridged" : tags.includes("Meme") ? "meme" : "other";
  const cap = finite(row.marketCap);
  const swaps = finite(row.swapCount);
  const social =
    (fa ? socials.byFa.get(fa) : undefined) ??
    (coinType ? socials.byCoin.get(coinType.toLowerCase()) : undefined) ??
    emptySocial;
  return {
    id,
    name: row.name,
    symbol: row.symbol,
    logoUrl: logoOf(row.logoUrl),
    marketCap: cap != null && cap > 0 ? cap : null,
    swaps: swaps != null && swaps >= 0 ? swaps : null,
    category,
    twitter: social.twitter,
    telegram: social.telegram,
    website: social.website,
    coinType,
    fa,
  };
}

async function loadBoard(): Promise<{ coins: MarketCoin[]; error: string | null }> {
  if (boardCache && Date.now() - boardCache.at < 60_000) {
    return { coins: boardCache.coins, error: null };
  }
  try {
    const [catalog, rageRes, atmosRes] = await Promise.all([
      fetchDexlynCatalog(),
      fetch(SUPRAGE, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(12_000),
      }).catch(() => null),
      fetch(supraMainnet.atmosList, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(12_000),
      }).catch(() => null),
    ]);
    if (!catalog.length) throw new Error("Dexlyn returned no tokens.");
    const socials = atmosRes && atmosRes.ok ? indexAtmos(await atmosRes.json()) : { byFa: new Map(), byCoin: new Map() };
    const rageByFa = new Map<string, MarketCoin>();
    const rageByCoin = new Map<string, MarketCoin>();
    if (rageRes && rageRes.ok) {
      const rage = asRecord(await rageRes.json());
      const rows = rage && Array.isArray(rage.tokens) ? rage.tokens : [];
      for (const row of rows) {
        const coin = mapCoin(row, socials);
        if (!coin) continue;
        if (coin.fa) rageByFa.set(coin.fa, coin);
        if (coin.coinType) rageByCoin.set(coin.coinType.toLowerCase(), coin);
      }
    }
    const supraUsd = catalog.find((row) => isDexlynNative(row))?.usd ?? null;
    const seen = new Set<string>();
    const coins: MarketCoin[] = [];
    for (const row of catalog) {
      if (seen.has(row.fa)) continue;
      seen.add(row.fa);
      coins.push(fromDexlyn(row, supraUsd, rageByFa, rageByCoin, socials));
    }
    coins.sort((a, b) => {
      const pin = Number(isDexlynNative({ symbol: b.symbol, fa: b.fa ?? "", coinType: b.coinType })) - Number(isDexlynNative({ symbol: a.symbol, fa: a.fa ?? "", coinType: a.coinType }));
      if (pin !== 0) return pin;
      return (b.marketCap ?? -1) - (a.marketCap ?? -1);
    });
    boardCache = { at: Date.now(), coins };
    return { coins, error: null };
  } catch (error) {
    if (boardCache?.coins.length) return { coins: boardCache.coins, error: null };
    return {
      coins: [],
      error: error instanceof Error ? error.message : "Dexlyn token list is unavailable.",
    };
  }
}

function fromDexlyn(
  row: DexlynListed,
  supraUsd: number | null,
  rageByFa: Map<string, MarketCoin>,
  rageByCoin: Map<string, MarketCoin>,
  socials: { byFa: Map<string, Social>; byCoin: Map<string, Social> },
): MarketCoin {
  const rage = rageByFa.get(row.fa) ?? (row.coinType ? rageByCoin.get(row.coinType.toLowerCase()) : undefined);
  const social =
    socials.byFa.get(row.fa) ?? (row.coinType ? socials.byCoin.get(row.coinType.toLowerCase()) : undefined) ?? emptySocial;
  return {
    id: row.fa,
    name: row.name,
    symbol: row.symbol,
    logoUrl: row.logoUrl ?? rage?.logoUrl ?? null,
    marketCap: rage?.marketCap ?? null,
    swaps: rage?.swaps ?? null,
    category: rage?.category ?? "other",
    twitter: social.twitter,
    telegram: social.telegram,
    website: social.website,
    coinType: row.coinType,
    fa: row.fa,
  };
}

export const getMarketBoard = createServerFn({ method: "GET" }).handler(async () => loadBoard());

function parseCost(body: Record<string, unknown>): CoinCost | null {
  if (body.success !== true) return null;
  const pnl = asRecord(body.pnl);
  const trades = Array.isArray(body.trades) ? body.trades.length : 0;
  if (!pnl) {
    if (trades === 0 && body.truncated !== true) {
      return { complete: true, costBasisUsd: 0, positionTokens: 0, realizedUsd: 0, buys: 0, sells: 0 };
    }
    return null;
  }
  const costBasisUsd = finite(pnl.costBasis);
  const positionTokens = finite(pnl.position);
  const realizedUsd = finite(pnl.realized);
  const buys = finite(pnl.buys);
  const sells = finite(pnl.sells);
  if (costBasisUsd == null || positionTokens == null || realizedUsd == null || buys == null || sells == null) {
    return null;
  }
  const note = typeof body.partialityNote === "string" && body.partialityNote.trim().length > 0;
  const unpriced = finite(body.unpriced) ?? 0;
  const uncovered = finite(pnl.uncoveredSoldQty) ?? 0;
  return {
    complete: body.truncated !== true && !note && unpriced === 0 && uncovered === 0,
    costBasisUsd,
    positionTokens,
    realizedUsd,
    buys,
    sells,
  };
}

/** Indexed buys for the connected wallet. Missing or partial history returns null. */
export const readCoinCost = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const wallet = row && typeof row.wallet === "string" ? row.wallet.trim() : "";
    const asset = row && typeof row.asset === "string" ? row.asset.trim() : "";
    const decimals = row ? finite(row.decimals) : null;
    if (!/^0x[0-9a-fA-F]{64}$/.test(wallet)) throw new Error("Missing wallet.");
    const fa = padAsset(asset);
    if (!fa) throw new Error("Missing coin.");
    if (decimals == null || decimals < 0 || decimals > 18) throw new Error("Missing decimals.");
    return { wallet, asset: fa, decimals };
  })
  .handler(async ({ data }): Promise<CoinCost | null> => {
    const key = `${data.wallet.toLowerCase()}:${data.asset}:${data.decimals}`;
    const hit = costCache.get(key);
    if (hit && Date.now() - hit.at < 45_000) return hit.cost;
    try {
      const url = `${SUPRAGE}?mode=wallettrades&address=${encodeURIComponent(data.asset)}&wallet=${encodeURIComponent(data.wallet)}&decimals=${data.decimals}`;
      const response = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(String(response.status));
      const body = asRecord(await response.json());
      const cost = body ? parseCost(body) : null;
      costCache.set(key, { at: Date.now(), cost });
      return cost;
    } catch {
      const stale = costCache.get(key);
      if (stale) return stale.cost;
      costCache.set(key, { at: Date.now(), cost: null });
      return null;
    }
  });
