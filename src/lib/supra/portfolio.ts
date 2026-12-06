import { isNativeCoin, supraMainnet } from "./contracts.ts";
import { formatUnits } from "./format.ts";
import type { CoinBalance, ListedToken } from "./types.ts";

export type Holding = {
  coinType: string;
  symbol: string;
  name: string;
  logoUrl: string | null;
  amount: string;
  supra: number | null;
  tokenId: string | null;
  scam: boolean;
  native: boolean;
  verified: boolean;
};

/** Each coin valued in SUPRA from a real spot. Missing spot stays null. */
export function holdingsOf(coins: CoinBalance[], tokens: ListedToken[], connected: boolean): Holding[] {
  const rows = [...coins];
  if (connected && !rows.some((coin) => isNativeCoin(coin.coinType))) {
    rows.unshift({ coinType: supraMainnet.native.coinType, raw: "0", frozen: false });
  }
  return rows.map((coin) => {
    const native = isNativeCoin(coin.coinType);
    const known = tokens.find((token) => (native ? isNativeCoin(token.coinType) : token.coinType === coin.coinType));
    const decimals = known?.decimals ?? (native ? supraMainnet.native.decimals : null);
    const text = decimals == null ? null : formatUnits(coin.raw, decimals);
    const amountNum = text == null ? null : Number(text);
    let supra: number | null = null;
    if (amountNum != null && Number.isFinite(amountNum) && amountNum >= 0) {
      if (native) supra = amountNum;
      else if (known?.spotSupra != null) {
        const spot = Number(known.spotSupra);
        if (Number.isFinite(spot) && spot > 0) supra = amountNum * spot;
      }
    }
    return {
      coinType: coin.coinType,
      symbol: native ? "SUPRA" : (known?.symbol ?? "COIN"),
      name: native ? "SUPRA" : (known?.name ?? "Coin"),
      logoUrl: known?.logoUrl ?? (native ? "https://prod-cdn.dexlyn.com/supra.svg" : null),
      amount: text ?? `${coin.raw} raw`,
      supra: supra != null && Number.isFinite(supra) ? supra : null,
      tokenId: known && !native ? known.tokenId : null,
      scam: known?.listing === "scam",
      native,
      verified: native || known?.listing === "verified",
    };
  });
}

export function portfolioSupra(rows: Holding[]) {
  let total = 0;
  let priced = 0;
  let unpriced = 0;
  for (const row of rows) {
    if (row.supra == null) {
      unpriced += 1;
      continue;
    }
    total += row.supra;
    priced += 1;
  }
  return { total, priced, unpriced };
}

/** Native always stays. Other coins with an empty balance do not. */
export function hasBalance(row: Holding) {
  if (row.native) return true;
  return row.amount !== "0" && row.amount !== "0 raw";
}
