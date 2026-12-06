import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CoinList } from "@/components/coin-list";
import { cn } from "@/lib/cn";
import { isNativeCoin } from "@/lib/supra/contracts";
import { knownHolders } from "@/lib/supra/format";
import { useUi } from "@/lib/ui-state";
import type { ListedToken } from "@/lib/supra/types";

const root = getRouteApi("__root__");

type CoinTab = "priced" | "atmos" | "holders" | "all";

const TABS: Array<{ id: CoinTab; label: string }> = [
  { id: "priced", label: "Priced" },
  { id: "atmos", label: "Atmos" },
  { id: "holders", label: "Most holders" },
  { id: "all", label: "All" },
];

export const Route = createFileRoute("/markets")({
  component: Markets,
});

function countsOf(tokens: ListedToken[]) {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token.symbol, (counts.get(token.symbol) ?? 0) + 1);
  return counts;
}

function Markets() {
  const boot = root.useLoaderData();
  const ui = useUi();
  const [tab, setTab] = useState<CoinTab>("priced");
  const q = ui.q.trim().toLowerCase();
  const counts = useMemo(() => countsOf(boot.tokens), [boot.tokens]);

  let rows = boot.tokens.filter((token) => token.listing !== "scam");
  if (tab === "priced") rows = rows.filter((token) => token.spotSupra != null || isNativeCoin(token.coinType));
  if (tab === "atmos") rows = rows.filter((token) => token.venue === "atmos" || token.venue === "both");
  if (q) {
    rows = rows.filter((token) => {
      return (
        token.name.toLowerCase().includes(q) ||
        token.symbol.toLowerCase().includes(q) ||
        (token.coinType ?? "").toLowerCase().includes(q) ||
        (token.faMetadata ?? "").toLowerCase().includes(q)
      );
    });
  }
  rows = [...rows].sort((a, b) => {
    if (isNativeCoin(a.coinType)) return -1;
    if (isNativeCoin(b.coinType)) return 1;
    if (tab === "holders" || tab === "all") return (knownHolders(b) ?? -1) - (knownHolders(a) ?? -1);
    const aSpot = a.spotSupra ? Number(a.spotSupra) : -1;
    const bSpot = b.spotSupra ? Number(b.spotSupra) : -1;
    return bSpot - aSpot || a.symbol.localeCompare(b.symbol);
  });

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-center gap-2 overflow-x-auto border-b border-line px-4 py-2">
        <h1 className="mr-2 shrink-0 text-sm font-semibold">Coins</h1>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn("h-8 shrink-0 rounded-md px-2.5 text-sm", tab === item.id ? "bg-panel font-semibold text-fg" : "text-muted")}
          >
            {item.label}
          </button>
        ))}
        <input
          value={ui.q}
          onChange={(event) => ui.setQ(event.target.value)}
          placeholder="Search coins"
          className="ml-auto h-8 min-w-36 rounded-md border border-line bg-panel px-2 text-sm outline-none"
        />
      </div>
      <CoinList tokens={rows} counts={counts} empty={boot.marketError ?? "No Supra coins match."} />
    </div>
  );
}
