import { INFRA_SYMBOLS } from "./contracts.ts";
import type { ListedToken, MarketView } from "@/lib/supra/types";

export function trimAmount(value: string) {
  if (!value.includes(".")) return value;
  const [whole, frac] = value.split(".");
  const cut = frac.slice(0, 6).replace(/0+$/, "");
  return cut ? `${whole}.${cut}` : whole;
}

export function compact(n: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function fullNum(n: number) {
  return new Intl.NumberFormat("en").format(n);
}

/** USD display. Two decimals. `signed` prefixes a gain or loss. */
export function formatUsd(value: number, signed = false) {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!signed) return value < 0 ? `-$${abs}` : `$${abs}`;
  if (value > 0) return `+$${abs}`;
  if (value < 0) return `-$${abs}`;
  return "$0.00";
}

/** Compact dollar figure for a market cap. Small values stay at two decimals. */
export function compactUsd(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "—";
  if (value >= 1000) return `$${compact(value)}`;
  return formatUsd(value);
}
export function supraToUsd(supra: string | number | null | undefined, price: number | null) {
  if (supra == null || price == null || !Number.isFinite(price) || price <= 0) return null;
  const amount = typeof supra === "number" ? supra : Number(supra);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const usd = amount * price;
  return Number.isFinite(usd) ? usd : null;
}

export function shortAddr(value: string) {
  if (value.length <= 14) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

export function shortId(id: string) {
  if (id.includes("::")) {
    const [addr, ...rest] = id.split("::");
    return `${shortAddr(addr)}::${rest[rest.length - 1]}`;
  }
  return shortAddr(id);
}

export function scanAddress(token: ListedToken) {
  if (token.coinType) return token.coinType.split("::")[0] ?? token.tokenId;
  if (token.faMetadata) return token.faMetadata;
  if (token.tokenId.includes("::")) return token.tokenId.split("::")[0] ?? token.tokenId;
  return token.tokenId;
}

export function scanHref(address: string) {
  return `https://suprascan.io/address/${address}`;
}

export function isInfra(token: ListedToken) {
  return INFRA_SYMBOLS.has(token.symbol.toUpperCase());
}

export function selectTokens(
  tokens: ListedToken[],
  view: MarketView,
  query: string,
  minHolders: number,
) {
  let list = tokens;
  if (view !== "all") list = list.filter((token) => !isInfra(token));
  if (view === "verified") list = list.filter((token) => token.listing === "verified");
  if (view === "unreviewed") list = list.filter((token) => token.listing !== "verified");
  if (minHolders > 0) list = list.filter((token) => token.holderCount >= minHolders);
  const q = query.trim().toLowerCase();
  if (q) {
    list = list.filter((token) => {
      return (
        token.symbol.toLowerCase().includes(q) ||
        token.name.toLowerCase().includes(q) ||
        token.tokenId.toLowerCase().includes(q) ||
        (token.coinType ?? "").toLowerCase().includes(q) ||
        (token.faMetadata ?? "").toLowerCase().includes(q)
      );
    });
  }
  return [...list].sort((a, b) => b.holderCount - a.holderCount);
}

export function symbolCounts(tokens: ListedToken[]) {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token.symbol, (counts.get(token.symbol) ?? 0) + 1);
  }
  return counts;
}

/** Holder totals the public index actually reported. A stored 0 on a Dexlyn-only coin is not a count. */
export function knownHolders(token: Pick<ListedToken, "kind" | "venue" | "holderCount">) {
  if (token.kind === "native") return null;
  if (token.venue === "index" || token.venue === "both" || token.holderCount > 0) return token.holderCount;
  return null;
}

export function formatUnits(raw: string, decimals: number) {
  if (!/^\d+$/.test(raw)) return null;
  const pad = raw.padStart(decimals + 1, "0");
  const whole = pad.slice(0, pad.length - decimals);
  const frac = pad.slice(pad.length - decimals).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

export function parseUnits(human: string, decimals: number) {
  const trimmed = human.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  if (frac.length > decimals) return null;
  const raw = `${whole}${frac.padEnd(decimals, "0")}`.replace(/^0+(?=\d)/, "");
  return BigInt(raw || "0");
}

export function rawToPercent(raw: string, percent: number) {
  if (!/^\d+$/.test(raw)) return null;
  return ((BigInt(raw) * BigInt(percent)) / 100n).toString();
}
