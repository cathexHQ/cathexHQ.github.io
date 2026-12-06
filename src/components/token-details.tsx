import { useState } from "react";
import { scanAddress, scanHref, shortId, knownHolders, fullNum } from "@/lib/supra/format";
import { cn } from "@/lib/cn";
import type { ListedToken } from "@/lib/supra/types";

const TABS = ["Holders", "Trades", "Transactions", "Token", "Pools"] as const;

export function TokenDetails({ token }: { token: ListedToken | null }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Holders");
  return (
    <div className="flex h-full min-h-56 flex-col">
      <div className="flex gap-1 overflow-x-auto border-b border-line px-2 py-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn("h-7 shrink-0 rounded-sm px-2 text-xs", tab === item ? "bg-panel-2 text-fg" : "text-muted")}
          >
            {item}
            {item === "Holders" && token && knownHolders(token) != null ? ` ${knownHolders(token)}` : ""}
          </button>
        ))}
      </div>
      <div className="scroll min-h-0 flex-1 overflow-auto p-3 text-sm text-muted">
        {!token ? <p>Choose a coin to inspect it.</p> : null}
        {token && tab === "Holders" ? (
          <p>
            {knownHolders(token) != null
              ? `The public index reports ${fullNum(knownHolders(token) as number)} holders and ${fullNum(token.walletHolderCount)} wallets.`
              : "The public index has no holder count for this coin."}{" "}
            Individual wallet rows are not in that feed, so this table is empty rather than filled with sample holders.{" "}
            <a className="text-buy" href={scanHref(scanAddress(token))} target="_blank" rel="noreferrer">
              Open the account on SupraScan
            </a>
            .
          </p>
        ) : null}
        {token && tab === "Trades" ? (
          <p>No live trade tape. Buys and sells are omitted until a verified event source is connected.</p>
        ) : null}
        {token && tab === "Transactions" ? (
          <p>Transaction hashes appear here only after a wallet submits one through StarKey and the chain accepts it.</p>
        ) : null}
        {token && tab === "Token" ? (
          <dl className="grid gap-2 sm:grid-cols-2">
            <Info label="Identifier" value={token.tokenId} />
            <Info label="Coin type" value={token.coinType ?? "—"} />
            <Info label="FA metadata" value={token.faMetadata ?? "—"} />
            <Info label="Decimals" value={String(token.decimals)} />
            <Info label="Standard" value={token.kind} />
            <Info label="Listing" value={token.listing} />
            <Info label="Short id" value={shortId(token.tokenId)} />
          </dl>
        ) : null}
        {token && tab === "Pools" ? (
          <p>No pool reserves are attached. CATHEX will not assume a constant-product pool for this asset.</p>
        ) : null}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-2xs uppercase tracking-wide text-faint">{label}</dt>
      <dd className="num break-all text-fg">{value}</dd>
    </div>
  );
}
