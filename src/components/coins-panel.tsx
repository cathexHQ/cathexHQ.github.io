import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import { TokenMark } from "@/components/token-mark";
import { cn } from "@/lib/cn";
import { useUi } from "@/lib/ui-state";
import { getMarketBoard, type MarketCoin } from "@/lib/supra/board";
import { padAsset } from "@/lib/supra/dexlyn-logos";
import { compact, compactUsd, knownHolders } from "@/lib/supra/format";
import { useSupraUsd } from "@/lib/supra/price";
import type { ListedToken } from "@/lib/supra/types";

type Sort = "trending" | "movers" | "meme" | "new" | "holders" | "soon";

const SORTS: Array<{ id: Sort; label: string }> = [
  { id: "trending", label: "Trending" },
  { id: "movers", label: "Movers" },
  { id: "meme", label: "Mayhem" },
  { id: "new", label: "New" },
  { id: "holders", label: "Most holders" },
  { id: "soon", label: "Soon" },
];

const WINDOWS = ["1h", "4h", "12h", "24h"] as const;

function listedOf(coin: MarketCoin, tokens: ListedToken[]) {
  const fa = coin.fa;
  return (
    tokens.find((token) => (fa ? padAsset(token.faMetadata) === fa : false)) ??
    tokens.find((token) => coin.coinType && token.coinType?.toLowerCase() === coin.coinType.toLowerCase()) ??
    null
  );
}

function usdPrice(token: ListedToken | null, supraUsd: number | null) {
  if (!token?.spotSupra || supraUsd == null) return null;
  const spot = Number(token.spotSupra);
  if (!Number.isFinite(spot) || spot <= 0) return null;
  return spot * supraUsd;
}

export function CoinsPanel({ tokens }: { tokens: ListedToken[] }) {
  const navigate = useNavigate();
  const ui = useUi();
  const supraUsd = useSupraUsd();
  const [sort, setSort] = useState<Sort>("trending");
  const [span, setSpan] = useState<(typeof WINDOWS)[number]>("1h");
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    async function pull() {
      try {
        const next = await getMarketBoard();
        if (cancel) return;
        setCoins(next.coins);
        setError(next.error);
      } catch (err) {
        if (!cancel) setError(err instanceof Error ? err.message : "Dexlyn’s token list is unavailable.");
      } finally {
        if (!cancel) setLoaded(true);
      }
    }
    void pull();
    const timer = window.setInterval(() => void pull(), 120_000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, []);

  const q = ui.q.trim().toLowerCase();
  let rows = coins.filter((coin) => {
    if (!q) return true;
    return (
      coin.name.toLowerCase().includes(q) ||
      coin.symbol.toLowerCase().includes(q) ||
      (coin.coinType ?? "").toLowerCase().includes(q) ||
      (coin.fa ?? "").toLowerCase().includes(q)
    );
  });
  if (sort === "meme") rows = rows.filter((coin) => coin.category === "meme");
  if (sort === "soon") rows = rows.filter((coin) => coin.marketCap == null && coin.swaps == null);
  const hotCut = [...rows].sort((a, b) => (b.swaps ?? -1) - (a.swaps ?? -1))[Math.min(4, Math.max(rows.length - 1, 0))]?.swaps ?? null;
  rows = [...rows].sort((a, b) => {
    if (sort === "holders") {
      const ha = listedOf(a, tokens);
      const hb = listedOf(b, tokens);
      return (hb ? (knownHolders(hb) ?? -1) : -1) - (ha ? (knownHolders(ha) ?? -1) : -1);
    }
    if (sort === "movers") return (b.marketCap ?? -1) - (a.marketCap ?? -1);
    if (sort === "new") return a.symbol.localeCompare(b.symbol);
    return (b.swaps ?? -1) - (a.swaps ?? -1) || (b.marketCap ?? -1) - (a.marketCap ?? -1);
  });

  return (
    <section className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">
        <h2 className="text-sm font-semibold">Coins</h2>
        <span className="ml-auto text-2xs text-faint">{span}</span>
      </header>
      <div className="flex items-center gap-3 overflow-x-auto border-b border-line px-3">
        {SORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSort(item.id)}
            className={cn(
              "shrink-0 border-b-2 border-transparent py-2 text-xs text-faint",
              sort === item.id && "border-buy font-semibold text-fg",
            )}
          >
            {item.label}
          </button>
        ))}
        <div className="ml-auto flex shrink-0 gap-1 py-1.5">
          {WINDOWS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSpan(id)}
              title="Hourly price change is not published for these Supra coins"
              className={cn(
                "h-6 rounded-md px-1.5 text-2xs text-faint",
                span === id && "bg-buy/15 font-semibold text-buy",
              )}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
      <p className="px-3 py-1.5 text-2xs text-faint">
        Dexlyn list. Market cap and swaps only when Suprage has them. {span} price change is not on this feed, so it stays blank.
      </p>
      <ul className="scroll min-h-0 flex-1 overflow-y-auto">
        {!loaded ? <li className="px-3 py-6 text-sm text-muted">Loading Dexlyn coins…</li> : null}
        {loaded && error && !rows.length ? <li className="px-3 py-6 text-sm text-muted">{error}</li> : null}
        {loaded && !error && !rows.length ? <li className="px-3 py-6 text-sm text-muted">No Supra coins match.</li> : null}
        {rows.map((coin) => {
          const listed = listedOf(coin, tokens);
          const holders = listed ? knownHolders(listed) : null;
          const price = usdPrice(listed, supraUsd);
          const hot = coin.swaps != null && hotCut != null && coin.swaps >= hotCut && coin.swaps > 0;
          const tradeId = listed?.tokenId ?? coin.coinType ?? coin.fa ?? coin.id;
          return (
            <li key={coin.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => void navigate({ to: "/trade", search: { token: tradeId } })}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-panel"
              >
                <TokenMark symbol={coin.symbol} logoUrl={coin.logoUrl ?? listed?.logoUrl} className="!size-8 !rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1">
                    <span className="truncate text-xs font-semibold">{coin.name}</span>
                    {listed?.listing === "verified" ? <span className="text-2xs text-buy">✓</span> : null}
                    {hot ? <span className="rounded bg-sell/15 px-1 text-[10px] font-semibold text-sell">HOT</span> : null}
                  </span>
                  <span className="flex items-center gap-1.5 text-2xs text-faint">
                    <span className="num">{price != null ? compactUsd(price) : "—"}</span>
                    <span className="truncate">{coin.symbol}</span>
                    {coin.twitter ? <XIcon /> : null}
                    {coin.telegram ? <span>✈</span> : null}
                    {coin.website ? <Globe className="size-3" /> : null}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="num block text-xs font-semibold">{coin.marketCap != null ? compactUsd(coin.marketCap) : "—"}</span>
                  <span className="num block text-2xs text-faint">{holders != null ? `${compact(holders)}` : "—"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9.5 6.9 14.8 1h-1.3L8.9 6 5.2 1H1l5.6 8.1L1 15h1.3l4.9-5.4L10.8 15H15L9.5 6.9Zm-1.7 2L7.2 8.1 2.8 2h1.8l3.5 4.9.6.8 4.6 6.5h-1.8L7.8 8.9Z"
      />
    </svg>
  );
}
