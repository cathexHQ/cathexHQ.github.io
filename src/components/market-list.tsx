import { type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Globe, Star } from "lucide-react";
import { TokenMark } from "@/components/token-mark";
import { cn } from "@/lib/cn";
import { useUi } from "@/lib/ui-state";
import type { MarketCoin } from "@/lib/supra/board";
import { padAsset } from "@/lib/supra/dexlyn-logos";
import { compact, compactUsd, knownHolders } from "@/lib/supra/format";
import type { ListedToken } from "@/lib/supra/types";

function indexTokens(tokens: ListedToken[]) {
  const map = new Map<string, ListedToken>();
  for (const token of tokens) {
    map.set(token.tokenId.toLowerCase(), token);
    if (token.coinType) map.set(token.coinType.toLowerCase(), token);
    const fa = padAsset(token.faMetadata);
    if (fa) map.set(fa, token);
  }
  return map;
}

function SocialIcon({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      onClick={(event) => event.stopPropagation()}
      className="grid size-4 place-items-center text-faint"
    >
      {children}
    </a>
  );
}

export function MarketList({
  coins,
  tokens,
  empty,
}: {
  coins: MarketCoin[];
  tokens: ListedToken[];
  empty: string;
}) {
  const navigate = useNavigate();
  const { watch, toggleWatch } = useUi();
  const index = indexTokens(tokens);
  if (!coins.length) {
    return <p className="px-4 py-8 text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className="scroll min-h-0 flex-1 overflow-y-auto">
      {coins.map((coin) => {
        const listed = (coin.fa ? index.get(coin.fa) : undefined) ?? (coin.coinType ? index.get(coin.coinType.toLowerCase()) : undefined) ?? null;
        const tradeId = listed?.tokenId ?? coin.coinType ?? coin.fa ?? coin.id;
        const holders = listed ? knownHolders(listed) : null;
        const saved = listed ? watch.includes(listed.tokenId) : false;
        function open() {
          void navigate({ to: "/trade", search: { token: tradeId } });
        }
        return (
          <li key={coin.id} className="border-b border-line">
            <div
              role="link"
              tabIndex={0}
              onClick={open}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                open();
              }}
              className="flex cursor-pointer items-center gap-2 px-3 py-2.5"
            >
              {listed ? (
                <button
                  type="button"
                  className="grid size-8 shrink-0 place-items-center text-faint"
                  aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleWatch(listed.tokenId);
                  }}
                >
                  <Star className={cn("size-3.5", saved && "fill-buy text-buy")} />
                </button>
              ) : (
                <span className="size-8 shrink-0" />
              )}
              <TokenMark symbol={coin.symbol} logoUrl={coin.logoUrl ?? listed?.logoUrl} className="!size-10 !rounded-xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-fg">{coin.name}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted">
                  <span className="truncate">{coin.symbol}</span>
                  {coin.twitter ? (
                    <SocialIcon href={coin.twitter} label={`${coin.symbol} on X`}>
                      <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M9.5 6.9 14.8 1h-1.3L8.9 6 5.2 1H1l5.6 8.1L1 15h1.3l4.9-5.4L10.8 15H15L9.5 6.9Zm-1.7 2L7.2 8.1 2.8 2h1.8l3.5 4.9.6.8 4.6 6.5h-1.8L7.8 8.9Z"
                        />
                      </svg>
                    </SocialIcon>
                  ) : null}
                  {coin.telegram ? (
                    <SocialIcon href={coin.telegram} label={`${coin.symbol} on Telegram`}>
                      <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M14.7 2.2 12.6 13c-.1.6-.5.8-1 .5l-2.8-2.1-1.4 1.3c-.1.2-.3.3-.6.3l.2-2.9 5.3-4.8c.2-.2 0-.3-.3-.1L5.2 9.1 2.4 8.2c-.6-.2-.6-.6.1-.9L13.8 1.6c.5-.2 1 .1.9.6Z"
                        />
                      </svg>
                    </SocialIcon>
                  ) : null}
                  {coin.website ? (
                    <SocialIcon href={coin.website} label={`${coin.symbol} website`}>
                      <Globe className="size-3" />
                    </SocialIcon>
                  ) : null}
                </span>
              </span>
              <span className="shrink-0 text-right text-2xs leading-4">
                <span className="num block font-semibold text-cyan">
                  {coin.marketCap != null ? `${compactUsd(coin.marketCap)} MC` : "— MC"}
                </span>
                <span className="num block text-muted">{holders != null ? `${compact(holders)} holders` : "— holders"}</span>
                <span className="num block text-faint">{coin.swaps != null ? `${compact(coin.swaps)} TX` : "— TX"}</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
