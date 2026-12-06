import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { TokenMark } from "@/components/token-mark";
import { padAsset } from "@/lib/supra/dexlyn-logos";
import { compact, compactUsd, knownHolders } from "@/lib/supra/format";
import type { MarketCoin } from "@/lib/supra/board";
import type { ListedToken } from "@/lib/supra/types";

function listedOf(coin: MarketCoin, tokens: ListedToken[]) {
  return (
    tokens.find((token) => (coin.fa ? padAsset(token.faMetadata) === coin.fa : false)) ??
    tokens.find((token) => coin.coinType && token.coinType?.toLowerCase() === coin.coinType.toLowerCase()) ??
    null
  );
}

export function ExploreTable({
  coins,
  tokens,
  empty,
}: {
  coins: MarketCoin[];
  tokens: ListedToken[];
  empty: string;
}) {
  const navigate = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  if (!coins.length) return <p className="px-4 py-8 text-sm text-muted">{empty}</p>;
  return (
    <div className="scroll min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[980px] border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 bg-bg text-2xs text-faint">
          <tr className="border-b border-line">
            {["Token", "Chart", "Market cap", "ATH", "Age", "Trades", "24h volume", "Traders", "1h", "6h", "24h"].map((label) => (
              <th key={label} className="px-3 py-2 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {coins.map((coin) => {
            const listed = listedOf(coin, tokens);
            const holders = listed ? knownHolders(listed) : null;
            const tradeId = listed?.tokenId ?? coin.coinType ?? coin.fa ?? coin.id;
            return (
              <tr
                key={coin.id}
                className="cursor-pointer border-b border-line hover:bg-panel"
                onClick={() => void navigate({ to: "/trade", search: { token: tradeId } })}
                onMouseEnter={() => setHover(coin.id)}
                onMouseLeave={() => setHover((current) => (current === coin.id ? null : current))}
              >
                <td className="relative px-3 py-1.5">
                  <span className="flex items-center gap-2">
                    <TokenMark symbol={coin.symbol} logoUrl={coin.logoUrl ?? listed?.logoUrl} className="!size-7 !rounded-md" />
                    <span className="min-w-0">
                      <span className="block max-w-40 truncate font-semibold">{coin.name}</span>
                      <span className="block text-2xs text-faint">{coin.symbol}</span>
                    </span>
                  </span>
                  {hover === coin.id ? (
                    <span className="absolute top-8 left-3 z-20 flex items-center gap-2 rounded-md border border-line bg-panel px-2 py-2 shadow-lg">
                      <TokenMark symbol={coin.symbol} logoUrl={coin.logoUrl ?? listed?.logoUrl} className="!size-16 !rounded-lg" />
                      <span>
                        <span className="block text-sm font-semibold">{coin.name}</span>
                        <span className="block text-2xs text-faint">{coin.symbol} · Supra</span>
                      </span>
                    </span>
                  ) : null}
                </td>
                <td className="px-3 text-faint">—</td>
                <td className="num px-3">{coin.marketCap != null ? compactUsd(coin.marketCap) : "—"}</td>
                <td className="px-3 text-faint">—</td>
                <td className="px-3 text-faint">—</td>
                <td className="num px-3">{coin.swaps != null ? compact(coin.swaps) : "—"}</td>
                <td className="px-3 text-faint">—</td>
                <td className="num px-3">{holders != null ? compact(holders) : "—"}</td>
                <td className="px-3 text-faint">—</td>
                <td className="px-3 text-faint">—</td>
                <td className="px-3 text-faint">—</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
