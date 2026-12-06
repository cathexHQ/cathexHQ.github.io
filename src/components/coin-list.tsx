import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { TokenMark } from "@/components/token-mark";
import { cn } from "@/lib/cn";
import { useUi } from "@/lib/ui-state";
import { compact, knownHolders, trimAmount } from "@/lib/supra/format";
import type { ListedToken } from "@/lib/supra/types";

export function CoinList({
  tokens,
  counts,
  empty,
}: {
  tokens: ListedToken[];
  counts: Map<string, number>;
  empty: string;
}) {
  const { watch, toggleWatch } = useUi();
  if (!tokens.length) {
    return <p className="px-4 py-8 text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className="scroll min-h-0 flex-1 overflow-y-auto px-3 pb-2 md:grid md:grid-cols-2 md:content-start md:gap-2 md:px-6 xl:grid-cols-3 xl:px-8 2xl:grid-cols-4">
      {tokens.map((token) => {
        const holders = knownHolders(token);
        const wallets =
          token.venue === "index" || token.venue === "both" || token.walletHolderCount > 0 ? token.walletHolderCount : null;
        const shared = (counts.get(token.symbol) ?? 0) > 1;
        const saved = watch.includes(token.tokenId);
        return (
          <li key={token.tokenId} className="border-b border-line md:rounded-2xl md:border md:px-1">
            <div className="flex items-center gap-2 py-2.5">
              <button
                type="button"
                className="grid size-9 shrink-0 place-items-center text-faint"
                aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
                onClick={() => toggleWatch(token.tokenId)}
              >
                <Star className={cn("size-3.5", saved && "fill-buy text-buy")} />
              </button>
              <Link to="/trade" search={{ token: token.tokenId }} className="flex min-w-0 flex-1 items-center gap-2.5">
                <TokenMark symbol={token.symbol} verified={token.listing === "verified"} logoUrl={token.logoUrl} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-fg">{token.name}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted">
                    <span>{token.symbol}</span>
                    <span className="text-cyan">{holders != null ? `${compact(holders)} holders` : "— holders"}</span>
                    {shared ? <span className="text-faint">shared ticker</span> : null}
                  </span>
                </span>
                <span className="text-right">
                  <span className="num block text-xs text-cyan">
                    {token.spotSupra ? trimAmount(token.spotSupra) : wallets != null ? compact(wallets) : "—"}
                  </span>
                  <span className="mt-0.5 block text-2xs text-faint">
                    {token.spotSupra ? "SUPRA" : wallets != null ? "wallets" : ""}
                  </span>
                </span>
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
