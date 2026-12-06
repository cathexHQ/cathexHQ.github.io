import { createServerFn } from "@tanstack/react-start";
import { chooseLogo, DEXLYN_LOGOS, indexLogos, padAsset } from "@/lib/supra/dexlyn-logos";
import { dexlynSpot, fetchDexlynCatalog, isDexlynNative } from "@/lib/supra/dexlyn-catalog";
import { supraMainnet, isNativeCoin } from "@/lib/supra/contracts";
import { formatUnits } from "@/lib/supra/format";
import { buildDexlynSwapHex } from "@/lib/supra/swap-tx";
import { readSupraHistory, isHistoryFrame } from "@/lib/supra/history";
import { readSupraUsd } from "@/lib/supra/usd";
import type { AtmosProfile, Bootstrap, Candle, CoinBalance, ListedToken, WalletRead } from "@/lib/supra/types";

const RPC = supraMainnet.rpc;
const RESEARCH = supraMainnet.researchedAccount;

let serverCache: { at: number; data: Bootstrap } | null = null;
let clientCache: { at: number; data: Bootstrap } | null = null;

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function mapToken(value: unknown): ListedToken | null {
  const row = asRecord(value);
  if (!row || typeof row.tokenId !== "string") return null;
  return {
    tokenId: row.tokenId,
    symbol: typeof row.symbol === "string" && row.symbol ? row.symbol : "—",
    name: typeof row.name === "string" && row.name ? row.name : "Unnamed",
    kind: typeof row.kind === "string" ? row.kind : "unknown",
    coinType: typeof row.coinType === "string" ? row.coinType : null,
    faMetadata: typeof row.faMetadata === "string" ? row.faMetadata : null,
    decimals: typeof row.decimals === "number" ? row.decimals : 0,
    holderCount: typeof row.holderCount === "number" ? row.holderCount : 0,
    walletHolderCount: typeof row.walletHolderCount === "number" ? row.walletHolderCount : 0,
    listing: typeof row.listing === "string" ? row.listing : "unknown",
    logoUrl: null,
    venue: "index",
    spotSupra: null,
  };
}

type AtmosRow = {
  coinAddress: string | null;
  faAddress: string | null;
  name: string;
  symbol: string;
  decimals: number;
  logoUrl: string | null;
  verified: string;
};

function readAtmos(value: unknown): AtmosRow | null {
  const row = asRecord(value);
  if (!row || typeof row.symbol !== "string") return null;
  const coinAddress = typeof row.coinAddress === "string" ? row.coinAddress : null;
  const faAddress = typeof row.faAddress === "string" ? row.faAddress : null;
  if (!coinAddress && !faAddress) return null;
  return {
    coinAddress,
    faAddress,
    name: typeof row.name === "string" && row.name ? row.name : row.symbol,
    symbol: row.symbol,
    decimals: typeof row.decimals === "number" ? row.decimals : 8,
    logoUrl: typeof row.logoUrl === "string" ? row.logoUrl : null,
    verified: typeof row.verified === "string" ? row.verified.toLowerCase() : "unknown",
  };
}

function spotFromOut(outRaw: string, decimals: number) {
  if (!/^\d+$/.test(outRaw) || outRaw === "0") return null;
  const out = BigInt(outRaw);
  const scale = 10n ** BigInt(Math.max(0, decimals));
  const octas = (100_000_000n * scale) / out;
  if (octas <= 0n) return "< 0.00000001";
  return formatUnits(octas.toString(), 8);
}

async function dexSpot(coinType: string, decimals: number) {
  try {
    const response = await fetch(`${RPC}/rpc/v1/view`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0",
      },
      body: JSON.stringify({
        function: supraMainnet.dexlyn.quote,
        type_arguments: [supraMainnet.native.coinType, coinType, supraMainnet.dexlyn.curve],
        arguments: ["100000000"],
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return null;
    const body = asRecord(await response.json());
    const result = body && Array.isArray(body.result) ? body.result[0] : null;
    return typeof result === "string" || typeof result === "number" ? spotFromOut(String(result), decimals) : null;
  } catch {
    return null;
  }
}

function nativeSupra(): ListedToken {
  return {
    tokenId: supraMainnet.native.coinType,
    symbol: supraMainnet.native.symbol,
    name: "SUPRA",
    kind: "native",
    coinType: supraMainnet.native.coinType,
    faMetadata: null,
    decimals: supraMainnet.native.decimals,
    holderCount: 0,
    walletHolderCount: 0,
    listing: "verified",
    logoUrl: "https://prod-cdn.dexlyn.com/supra.svg",
    venue: "both",
    spotSupra: null,
  };
}

async function mergeAtmos(indexTokens: ListedToken[]) {
  const payload = await fetchJson(supraMainnet.atmosList);
  const rows = Array.isArray(payload) ? payload.map(readAtmos).filter((row): row is AtmosRow => Boolean(row)) : [];
  const byCoin = new Map<string, ListedToken>();
  for (const token of indexTokens) {
    if (token.coinType) byCoin.set(token.coinType, token);
    byCoin.set(token.tokenId, token);
  }
  const used = new Set<string>();
  const merged: ListedToken[] = [];
  for (const row of rows) {
    const id = row.coinAddress ?? row.faAddress ?? row.symbol;
    const existing = (row.coinAddress && byCoin.get(row.coinAddress)) || byCoin.get(id);
    const base: ListedToken = existing
      ? {
          ...existing,
          name: row.name,
          symbol: row.symbol,
          decimals: row.decimals,
          coinType: row.coinAddress ?? existing.coinType,
          faMetadata: row.faAddress ?? existing.faMetadata,
          listing: row.verified,
          logoUrl: row.logoUrl && !row.logoUrl.includes("IMAGE_NOT_FOUND") ? row.logoUrl : null,
          venue: "both",
        }
      : {
          tokenId: id,
          symbol: row.symbol,
          name: row.name,
          kind: row.coinAddress ? "coin" : "fa",
          coinType: row.coinAddress,
          faMetadata: row.faAddress,
          decimals: row.decimals,
          holderCount: 0,
          walletHolderCount: 0,
          listing: row.verified,
          logoUrl: row.logoUrl && !row.logoUrl.includes("IMAGE_NOT_FOUND") ? row.logoUrl : null,
          venue: "atmos",
          spotSupra: null,
        };
    if (existing) used.add(existing.tokenId);
    merged.push(base);
  }
  for (const token of indexTokens) {
    if (!used.has(token.tokenId)) merged.push(token);
  }
  const quoted = merged.filter(
    (token) =>
      token.coinType &&
      !isNativeCoin(token.coinType) &&
      token.listing !== "scam" &&
      token.venue !== "index",
  );
  const spots = new Map<string, string | null>();
  const logosPromise = liveDexlynLogos();
  for (let i = 0; i < quoted.length; i += 6) {
    const slice = quoted.slice(i, i + 6);
    const results = await Promise.all(slice.map((token) => dexSpot(token.coinType as string, token.decimals)));
    slice.forEach((token, index) => spots.set(token.tokenId, results[index]));
  }
  const logos = indexLogos([...DEXLYN_LOGOS, ...(await logosPromise)]);
  const mergedWithSpots = merged.map((token) => {
    const fa = padAsset(token.faMetadata);
    const extra = (fa ? logos.byFa.get(fa) : undefined) ?? (token.coinType ? logos.byCoin.get(token.coinType) : undefined) ?? null;
    return {
      ...token,
      spotSupra: spots.get(token.tokenId) ?? token.spotSupra,
      logoUrl: chooseLogo(token.logoUrl, extra),
    };
  });
  return [nativeSupra(), ...mergedWithSpots.filter((token) => !isNativeCoin(token.coinType))];
}

function indexListed(tokens: ListedToken[]) {
  const byFa = new Map<string, ListedToken>();
  const byCoin = new Map<string, ListedToken>();
  for (const token of tokens) {
    const fa = padAsset(token.faMetadata);
    if (fa) byFa.set(fa, token);
    if (token.coinType) byCoin.set(token.coinType, token);
    byFa.set(token.tokenId.toLowerCase(), token);
  }
  return { byFa, byCoin };
}

/** Add every Dexlyn swap token that the holder index and Atmos list missed. SUPRA stays first. */
async function mergeDexlyn(tokens: ListedToken[]) {
  const rows = await fetchDexlynCatalog();
  if (!rows.length) return tokens;
  const supraUsd = rows.find((row) => isDexlynNative(row))?.usd ?? null;
  const { byFa, byCoin } = indexListed(tokens);
  const extra: ListedToken[] = [];
  for (const row of rows) {
    const hit = byFa.get(row.fa) ?? (row.coinType ? byCoin.get(row.coinType) : undefined);
    const spot = isDexlynNative(row) ? null : dexlynSpot(row.usd, supraUsd);
    if (hit) {
      if (!hit.faMetadata) hit.faMetadata = row.fa;
      if (!hit.coinType && row.coinType) hit.coinType = row.coinType;
      if (!hit.logoUrl && row.logoUrl) hit.logoUrl = row.logoUrl;
      if (hit.spotSupra == null && spot) hit.spotSupra = spot;
      if (hit.symbol === "—" && row.symbol) hit.symbol = row.symbol;
      continue;
    }
    extra.push({
      tokenId: row.coinType ?? row.fa,
      symbol: row.symbol,
      name: row.name,
      kind: row.coinType ? "coin" : "fa",
      coinType: row.coinType,
      faMetadata: row.fa,
      decimals: row.decimals,
      holderCount: 0,
      walletHolderCount: 0,
      listing: "unknown",
      logoUrl: row.logoUrl,
      venue: "dexlyn",
      spotSupra: spot,
    });
  }
  const native = tokens.find((token) => isNativeCoin(token.coinType)) ?? nativeSupra();
  const rest = [...tokens.filter((token) => !isNativeCoin(token.coinType)), ...extra];
  return [native, ...rest];
}

async function probeResearch(): Promise<Bootstrap["research"]> {
  const base = {
    address: RESEARCH,
    sequence: null as string | null,
    moduleCount: null as number | null,
    resourceTypes: [] as string[],
    error: null as string | null,
    verdict: "",
  };
  try {
    const [account, modules, resources] = await Promise.all([
      fetchJson(`${RPC}/rpc/v3/accounts/${RESEARCH}`),
      fetchJson(`${RPC}/rpc/v3/accounts/${RESEARCH}/modules`),
      fetchJson(`${RPC}/rpc/v3/accounts/${RESEARCH}/resources`),
    ]);
    const accountRow = asRecord(account);
    if (accountRow && accountRow.sequence_number != null) {
      base.sequence = String(accountRow.sequence_number);
    }
    base.moduleCount = Array.isArray(modules) ? modules.length : null;
    const types = Array.isArray(resources)
      ? resources
          .map((item) => asRecord(item)?.type)
          .filter((item): item is string => typeof item === "string")
      : [];
    base.resourceTypes = types.slice(0, 24);
    const gamefi = types.some((type) => type.includes("::atmos_gamefi::"));
    const coins = types.filter((type) => type.includes("::coin::CoinStore<"));
    const parts = [
      base.moduleCount === 0
        ? "No published Move modules. This is not a DEX router, and CATHEX will not send swaps to it."
        : `Published module count: ${base.moduleCount ?? "unknown"}. Entry functions were not assumed.`,
    ];
    if (gamefi) {
      parts.push("Resources include an Atmos gamefi profile, which is wallet metadata, not a pool.");
    }
    if (coins.length) {
      parts.push(`${coins.length} coin store${coins.length === 1 ? "" : "s"} found on the account.`);
    }
    base.verdict = parts.join(" ");
    return base;
  } catch (error) {
    base.error = error instanceof Error ? error.message : "Research probe failed";
    base.verdict = "The supplied account could not be read from Supra mainnet RPC. It is not configured as a router.";
    return base;
  }
}

async function buildBootstrap(): Promise<Bootstrap> {
  const fetchedAt = new Date().toISOString();
  let chainId: number | null = null;
  let gasMedian: number | null = null;
  let rpcError: string | null = null;
  let marketError: string | null = null;
  let tokens: ListedToken[] = [];

  const [chainResult, gasResult, marketResult, research] = await Promise.all([
    fetchJson(`${RPC}/rpc/v1/transactions/chain_id`).catch((error: unknown) => error),
    fetchJson(`${RPC}/rpc/v3/transactions/estimate_gas_price`).catch((error: unknown) => error),
    fetchJson(supraMainnet.index.url).catch((error: unknown) => error),
    probeResearch(),
  ]);

  if (typeof chainResult === "number") chainId = chainResult;
  else if (chainResult && typeof chainResult === "object" && "chain_id" in chainResult) {
    const value = (chainResult as { chain_id?: unknown }).chain_id;
    chainId = typeof value === "number" ? value : null;
  } else if (chainResult instanceof Error) rpcError = chainResult.message;

  const gasRow = asRecord(gasResult);
  if (gasRow && typeof gasRow.median_gas_price === "number") gasMedian = gasRow.median_gas_price;
  else if (gasResult instanceof Error && !rpcError) rpcError = gasResult.message;

  const marketRow = asRecord(marketResult);
  const rows = marketRow && Array.isArray(marketRow.data) ? marketRow.data : null;
  if (rows) tokens = rows.map(mapToken).filter((token): token is ListedToken => Boolean(token));
  else marketError = marketResult instanceof Error ? marketResult.message : "Holder index unavailable";

  try {
    tokens = await mergeAtmos(tokens);
  } catch (error) {
    marketError = marketError ?? (error instanceof Error ? error.message : "Atmos token list unavailable");
  }
  try {
    tokens = await mergeDexlyn(tokens);
  } catch (error) {
    marketError = marketError ?? (error instanceof Error ? error.message : "Dexlyn token list unavailable");
  }
  if (!tokens.some((token) => isNativeCoin(token.coinType))) tokens = [nativeSupra(), ...tokens];

  return { fetchedAt, chainId, gasMedian, rpcError, marketError, tokens, research };
}

export const getSupraUsd = createServerFn({ method: "GET" }).handler(async () => {
  const usd = await readSupraUsd();
  return { usd, at: Date.now() };
});

export const getSupraHistory = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const frame = row && typeof row.frame === "string" ? row.frame : "";
    if (!isHistoryFrame(frame)) throw new Error("Missing range.");
    return { frame };
  })
  .handler(async ({ data }) => {
    const points = await readSupraHistory(data.frame);
    return { points };
  });

const supplyCache = new Map<string, { at: number; raw: string | null }>();

async function readCoinSupply(coinType: string) {
  const hit = supplyCache.get(coinType);
  if (hit && Date.now() - hit.at < 120_000) return hit.raw;
  let raw: string | null = null;
  try {
    const response = await fetch(`${RPC}/rpc/v1/view`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0",
      },
      body: JSON.stringify({
        function: "0x1::coin::supply",
        type_arguments: [coinType],
        arguments: [],
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (response.ok) {
      const body = asRecord(await response.json());
      const first = body && Array.isArray(body.result) ? asRecord(body.result[0]) : null;
      const vec = first && Array.isArray(first.vec) ? first.vec : [];
      raw = typeof vec[0] === "string" && /^\d+$/.test(vec[0]) ? vec[0] : null;
    }
  } catch {
    raw = null;
  }
  supplyCache.set(coinType, { at: Date.now(), raw });
  return raw;
}

/** USD market cap from on-chain supply, Dexlyn spot, and the live SUPRA price. */
export const getTokenMarketCap = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const tokenId = row && typeof row.tokenId === "string" ? row.tokenId.trim().slice(0, 200) : "";
    if (!tokenId) throw new Error("Missing token.");
    return { tokenId };
  })
  .handler(async ({ data }): Promise<{ usd: number | null }> => {
    const boot = await getSupraBootstrap();
    const token = boot.tokens.find((item) => item.tokenId === data.tokenId);
    if (!token?.coinType || isNativeCoin(token.coinType) || token.spotSupra == null) return { usd: null };
    const [raw, price] = await Promise.all([readCoinSupply(token.coinType), readSupraUsd()]);
    if (!raw || !price) return { usd: null };
    const units = Number(raw) / 10 ** token.decimals;
    const spot = Number(token.spotSupra);
    if (!Number.isFinite(units) || !Number.isFinite(spot) || units <= 0 || spot <= 0) return { usd: null };
    const usd = units * spot * price;
    return { usd: Number.isFinite(usd) && usd > 0 ? usd : null };
  });

export const getSupraBootstrap = createServerFn({ method: "GET" }).handler(async () => {
  if (serverCache && Date.now() - serverCache.at < 45_000) return serverCache.data;
  const data = await buildBootstrap();
  serverCache = { at: Date.now(), data };
  return data;
});

export async function loadBoot() {
  const cache = typeof window === "undefined" ? serverCache : clientCache;
  if (cache && Date.now() - cache.at < 20_000) return cache.data;
  try {
    const data = await getSupraBootstrap();
    const next = { at: Date.now(), data };
    if (typeof window === "undefined") serverCache = next;
    else clientCache = next;
    return data;
  } catch (error) {
    return {
      fetchedAt: new Date().toISOString(),
      chainId: null,
      gasMedian: null,
      rpcError: error instanceof Error ? error.message : "Bootstrap failed",
      marketError: "Holder index was not loaded",
      tokens: [],
      research: {
        address: RESEARCH,
        sequence: null,
        moduleCount: null,
        resourceTypes: [],
        error: "not loaded",
        verdict: "Live probe did not run.",
      },
    } satisfies Bootstrap;
  }
}

function parseCoins(resources: unknown): CoinBalance[] {
  if (!Array.isArray(resources)) return [];
  const coins: CoinBalance[] = [];
  for (const item of resources) {
    const row = asRecord(item);
    const type = row && typeof row.type === "string" ? row.type : "";
    const match = type.match(/^0x1::coin::CoinStore<(.+)>$/);
    if (!match || !row) continue;
    const data = asRecord(row.data);
    const coin = data ? asRecord(data.coin) : null;
    const raw = coin && typeof coin.value === "string" ? coin.value : null;
    if (!raw || !/^\d+$/.test(raw)) continue;
    coins.push({
      coinType: match[1],
      raw,
      frozen: data?.frozen === true,
    });
  }
  return coins;
}

function textField(data: Record<string, unknown> | null, key: string) {
  const value = data?.[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : null;
}

function parseAtmos(resources: unknown): AtmosProfile | null {
  if (!Array.isArray(resources)) return null;
  let profile: Record<string, unknown> | null = null;
  let missions: Record<string, unknown> | null = null;
  for (const item of resources) {
    const row = asRecord(item);
    const type = row && typeof row.type === "string" ? row.type : "";
    const data = row ? asRecord(row.data) : null;
    if (type.endsWith("::atmos_gamefi::UserProfile")) profile = data;
    if (type.endsWith("::atmos_gamefi::UserMissionData")) missions = data;
  }
  if (!profile) return null;
  return {
    username: textField(profile, "username"),
    level: textField(profile, "current_level"),
    xp: textField(profile, "current_xp"),
    streak: textField(profile, "current_streak"),
    followers: textField(profile, "followers_count"),
    following: textField(profile, "following_count"),
    activeDays: textField(profile, "total_active_days"),
    missionsCompleted: textField(missions, "total_missions_completed"),
    season: textField(missions, "current_season"),
  };
}

export const readWallet = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const address =
      input && typeof input === "object" && "address" in input
        ? String((input as { address: unknown }).address).trim()
        : "";
    if (!/^0x[0-9a-fA-F]{64}$/.test(address)) {
      throw new Error("StarKey returned an address CATHEX cannot query.");
    }
    return { address };
  })
  .handler(async ({ data }): Promise<WalletRead> => {
    try {
      const [account, resources] = await Promise.all([
        fetchJson(`${RPC}/rpc/v3/accounts/${data.address}`),
        fetchJson(`${RPC}/rpc/v3/accounts/${data.address}/resources`),
      ]);
      const accountRow = asRecord(account);
      return {
        ok: true,
        address: data.address,
        sequence: accountRow && accountRow.sequence_number != null ? String(accountRow.sequence_number) : null,
        coins: parseCoins(resources),
        atmos: parseAtmos(resources),
        error: null,
      };
    } catch (error) {
      return {
        ok: false,
        address: data.address,
        sequence: null,
        coins: [],
        atmos: null,
        error: error instanceof Error ? error.message : "Wallet read failed",
      };
    }
  });

const SUPRA_FA = `0x${"0".repeat(63)}a`;

function padFa(value: string) {
  const hex = value.toLowerCase().replace(/^0x/, "");
  if (!/^[0-9a-f]+$/.test(hex) || hex.length > 64) return null;
  return `0x${hex.padStart(64, "0")}`;
}

export const getDexlynChart = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const fa = row && typeof row.fa === "string" ? row.fa : "";
    const frame = row && (row.frame === "4H" || row.frame === "1W") ? row.frame : "1D";
    const padded = padFa(fa);
    if (!padded || padded === SUPRA_FA) throw new Error("This coin has no Dexlyn fungible-asset address.");
    return { fa: padded, frame };
  })
  .handler(async ({ data }): Promise<{ candles: Candle[]; error: string | null }> => {
    try {
      const response = await fetch(supraMainnet.dexlyn.chart, {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({
          timeframe: data.frame,
          fa_address_x: data.fa,
          fa_address_y: SUPRA_FA,
          isUSDCChart: false,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      const body = asRecord(await response.json());
      const payload = body ? asRecord(body.data) : null;
      const rows = payload && Array.isArray(payload.data) ? payload.data : [];
      const candles = rows
        .map((item) => {
          const row = asRecord(item);
          if (!row) return null;
          const time = Number(row.time);
          const open = Number(row.open);
          const high = Number(row.high);
          const low = Number(row.low);
          const close = Number(row.close);
          if (![time, open, high, low, close].every(Number.isFinite)) return null;
          return { time: Math.floor(time / 1000), open, high, low, close };
        })
        .filter((item): item is Candle => Boolean(item))
        .slice(-180);
      if (!candles.length) return { candles: [], error: "Dexlyn returned no candles for this pair." };
      return { candles, error: null };
    } catch (error) {
      return { candles: [], error: error instanceof Error ? error.message : "Chart request failed" };
    }
  });

const DEXLYN_ADDR = supraMainnet.dexlyn.quote.split("::")[0];

async function dexView(name: string, types: string[], args: string[]) {
  const response = await fetch(`${RPC}/rpc/v1/view`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0",
    },
    body: JSON.stringify({
      function: `${DEXLYN_ADDR}::router::${name}`,
      type_arguments: types,
      arguments: args,
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Dexlyn view HTTP ${response.status}`);
  const body = asRecord(await response.json());
  return body && Array.isArray(body.result) ? body.result[0] : null;
}

export const quoteDexlyn = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const coinIn = row && typeof row.coinIn === "string" ? row.coinIn.trim() : "";
    const coinOut = row && typeof row.coinOut === "string" ? row.coinOut.trim() : "";
    const amountIn = row && typeof row.amountIn === "string" ? row.amountIn.trim() : "";
    if (!coinIn.includes("::") || !coinOut.includes("::")) {
      throw new Error("Dexlyn's coin swap needs two coin types.");
    }
    if (coinIn === coinOut) throw new Error("Choose two different coins.");
    if (!/^\d+$/.test(amountIn) || amountIn === "0") throw new Error("Amount is empty.");
    return { coinIn, coinOut, amountIn };
  })
  .handler(async ({ data }): Promise<{ amountOut: string | null; error: string | null }> => {
    const types = [data.coinIn, data.coinOut, supraMainnet.dexlyn.curve];
    try {
      const exists = await dexView("is_swap_exists", types, []);
      if (exists !== true) {
        return { amountOut: null, error: "No Dexlyn uncorrelated pool for this pair." };
      }
      const out = await dexView("get_amount_out", types, [data.amountIn]);
      const amountOut = typeof out === "string" || typeof out === "number" ? String(out) : "";
      if (!/^\d+$/.test(amountOut) || amountOut === "0") {
        return { amountOut: null, error: "Dexlyn quoted zero output." };
      }
      return { amountOut, error: null };
    } catch (error) {
      return { amountOut: null, error: error instanceof Error ? error.message : "Quote failed" };
    }
  });

export const buildSwapTransaction = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const address = row && typeof row.address === "string" ? row.address.trim() : "";
    const coinIn = row && typeof row.coinIn === "string" ? row.coinIn.trim() : "";
    const coinOut = row && typeof row.coinOut === "string" ? row.coinOut.trim() : "";
    const amountIn = row && typeof row.amountIn === "string" ? row.amountIn.trim() : "";
    const minOut = row && typeof row.minOut === "string" ? row.minOut.trim() : "";
    if (!/^0x[0-9a-fA-F]{64}$/.test(address)) throw new Error("Connect a Supra address before swapping.");
    if (!coinIn.includes("::") || !coinOut.includes("::") || coinIn === coinOut) {
      throw new Error("Dexlyn's coin swap needs two different coin types.");
    }
    if (!/^\d+$/.test(amountIn) || amountIn === "0" || !/^\d+$/.test(minOut) || minOut === "0") {
      throw new Error("Amount or minimum received is empty.");
    }
    return { address, coinIn, coinOut, amountIn, minOut };
  })
  .handler(async ({ data }) => {
    const exists = await dexView("is_swap_exists", [data.coinIn, data.coinOut, supraMainnet.dexlyn.curve], []);
    if (exists !== true) throw new Error("No Dexlyn uncorrelated pool for this pair.");
    const hex = await buildDexlynSwapHex(data);
    if (!/^[0-9a-fA-F]+$/.test(hex)) throw new Error("Could not serialize the swap.");
    return { data: hex };
  });

const DEXLYN_TOKEN_ACTION = "40da3b20cc7ca0332a3fe8e7a53835824df3483f1d";

async function liveDexlynLogos() {
  try {
    const response = await fetch("https://app.dexlyn.com/", {
      method: "POST",
      headers: {
        accept: "text/x-component",
        "content-type": "text/plain;charset=UTF-8",
        "next-action": DEXLYN_TOKEN_ACTION,
        "user-agent": "Mozilla/5.0",
      },
      body: JSON.stringify([{ filter: [] }]),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return [];
    const text = await response.text();
    const idx = text.indexOf('{"code"');
    if (idx < 0) return [];
    const payload = asRecord(JSON.parse(text.slice(idx).split("\n")[0]));
    const data = payload ? asRecord(payload.data) : null;
    const rows = data && Array.isArray(data.data) ? data.data : [];
    return rows.flatMap((item) => {
      const row = asRecord(item);
      if (!row || typeof row.brandImage !== "string") return [];
      return [
        {
          fa: typeof row.faAddress === "string" ? row.faAddress : "",
          coin: typeof row.tokenPath === "string" ? row.tokenPath : "",
          logo: row.brandImage,
        },
      ];
    });
  } catch {
    return [];
  }
}
