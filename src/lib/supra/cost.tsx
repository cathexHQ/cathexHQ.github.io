import { useEffect, useState } from "react";
import { readCoinCost, type CoinCost } from "@/lib/supra/board";
import { padAsset } from "@/lib/supra/dexlyn-logos";

const cache = new Map<string, { at: number; cost: CoinCost | null }>();
const pending = new Map<string, Promise<CoinCost | null>>();

/** One wallet's indexed buy history for a coin. Null while unknown or when the wallet is disconnected. */
export function useCoinCost(asset: string | null | undefined, wallet: string | null | undefined, decimals: number) {
  const fa = asset ? padAsset(asset) : null;
  const key = fa && wallet && /^0x[0-9a-fA-F]{64}$/.test(wallet) ? `${wallet.toLowerCase()}:${fa}:${decimals}` : "";
  const [cost, setCost] = useState<CoinCost | null>(key ? (cache.get(key)?.cost ?? null) : null);
  useEffect(() => {
    if (!key || !fa || !wallet) return;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 45_000) {
      setCost(hit.cost);
      return;
    }
    let cancel = false;
    const job =
      pending.get(key) ??
      readCoinCost({ data: { asset: fa, wallet, decimals } }).catch(() => null);
    pending.set(key, job);
    void job.then((value) => {
      pending.delete(key);
      cache.set(key, { at: Date.now(), cost: value });
      if (!cancel) setCost(value);
    });
    return () => {
      cancel = true;
    };
  }, [key, fa, wallet, decimals]);
  return key ? cost : null;
}
