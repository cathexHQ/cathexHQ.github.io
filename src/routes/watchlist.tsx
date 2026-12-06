import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { CoinList } from "@/components/coin-list";
import { Page } from "@/components/page";
import { symbolCounts } from "@/lib/supra/format";
import { useUi } from "@/lib/ui-state";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/watchlist")({
  component: Watchlist,
});

function Watchlist() {
  const boot = root.useLoaderData();
  const { watch } = useUi();
  const tokens = boot.tokens.filter((token) => watch.includes(token.tokenId));
  return (
    <Page title="Watchlist" note="Stars are stored in this browser, not on a CATHEX account.">
      <div className="h-[70dvh] overflow-hidden rounded-md border border-line">
        <CoinList
          tokens={tokens}
          counts={symbolCounts(boot.tokens)}
          empty="No starred assets yet. Use the star on a coin row."
        />
      </div>
    </Page>
  );
}
