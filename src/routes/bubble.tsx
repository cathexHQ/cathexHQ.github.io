import { createFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { Page } from "@/components/page";
import { compact, knownHolders, selectTokens } from "@/lib/supra/format";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/bubble")({
  component: Bubble,
});

function Bubble() {
  const boot = root.useLoaderData();
  const navigate = useNavigate();
  const tokens = selectTokens(boot.tokens, "held", "", 0).filter((token) => knownHolders(token) != null).slice(0, 48);
  const max = tokens[0]?.holderCount || 1;
  return (
    <Page
      title="Bubble map"
      note="Size is holder count. Color is not performance — price change is unavailable, so every bubble stays neutral."
    >
      <div className="relative h-[68dvh] overflow-hidden rounded-md border border-line bg-panel">
        {tokens.map((token, index) => {
          const angle = index * 2.399963;
          const radius = 6 + Math.sqrt(index) * 7.2;
          const x = 50 + Math.cos(angle) * radius * 0.42;
          const y = 50 + Math.sin(angle) * radius * 0.34;
          const size = 28 + Math.sqrt(token.holderCount / max) * 86;
          return (
            <button
              key={token.tokenId}
              type="button"
              onClick={() => void navigate({ to: "/trade", search: { token: token.tokenId } })}
              className="absolute grid place-items-center rounded-full border border-line bg-panel-2 text-center leading-tight hover:border-buy"
              style={{
                width: size,
                height: size,
                left: `${x}%`,
                top: `${y}%`,
                transform: "translate(-50%, -50%)",
              }}
              title={`${token.name} · ${knownHolders(token)} holders`}
            >
              <span className="px-1 text-2xs font-semibold text-fg">{token.symbol}</span>
              <span className="num text-2xs text-muted">{compact(knownHolders(token) as number)}</span>
            </button>
          );
        })}
      </div>
    </Page>
  );
}
