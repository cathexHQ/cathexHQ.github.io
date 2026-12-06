import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { Callouts } from "@/components/callouts";
import { isNativeCoin } from "@/lib/supra/contracts";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    compose: search.compose === "1" ? "1" : "",
    post: typeof search.post === "string" ? search.post : "",
  }),
  component: Home,
});

function Home() {
  const boot = root.useLoaderData();
  const { post, compose } = Route.useSearch();
  const tokens = [...boot.tokens]
    .filter((token) => token.listing !== "scam")
    .sort(
      (a, b) =>
        Number(isNativeCoin(b.coinType)) - Number(isNativeCoin(a.coinType)) ||
        a.symbol.localeCompare(b.symbol),
    );
  return (
    <div className="h-full min-h-0">
      <Callouts tokens={tokens} highlight={post} compose={compose === "1"} />
    </div>
  );
}