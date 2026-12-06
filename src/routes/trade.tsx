import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChartPanel } from "@/components/chart-panel";
import { supraPosition } from "@/components/callouts";
import { Face, age } from "@/components/face";
import { DisplayName } from "@/components/verified-badge";
import { FollowButton } from "@/components/follow-button";
import { TradeTicket } from "@/components/trade-ticket";
import { cn } from "@/lib/cn";
import { useSocial } from "@/lib/social/state";
import { fullNum, knownHolders } from "@/lib/supra/format";
import { CALLOUT_CHARS, CALLOUT_WORDS, countWords } from "@/lib/social/text";
import { padAsset } from "@/lib/supra/dexlyn-logos";
import { useWallet } from "@/lib/wallet";
import type { ListedToken } from "@/lib/supra/types";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/trade")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: Trade,
});

type Tab = "callouts" | "holders" | "about";

function findToken(tokens: ListedToken[], tokenId: string) {
  if (!tokenId) return null;
  const direct = tokens.find((item) => item.tokenId === tokenId);
  if (direct) return direct;
  const lower = tokenId.toLowerCase();
  const fa = padAsset(tokenId);
  return (
    tokens.find((item) => item.coinType?.toLowerCase() === lower) ??
    tokens.find((item) => (fa ? padAsset(item.faMetadata) === fa : item.faMetadata?.toLowerCase() === lower)) ??
    null
  );
}

function Trade() {
  const boot = root.useLoaderData();
  const { token: tokenId } = Route.useSearch();
  const token = findToken(boot.tokens, tokenId);
  const holders = token ? knownHolders(token) : null;
  const social = useSocial();
  const wallet = useWallet();
  const [tab, setTab] = useState<Tab>("callouts");
  const [tradeOpen, setTradeOpen] = useState(false);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const posts = social.callouts.filter((post) => post.tokenId === token?.tokenId && !post.parentId);
  const coins = wallet.read?.ok ? wallet.read.coins : [];

  async function publish() {
    if (!token) return;
    const body = text.trim();
    if (!wallet.address) {
      setNotice("Connect StarKey to comment. That creates your public profile.");
      return;
    }
    if (countWords(body) > CALLOUT_WORDS) {
      setNotice(`Comments can be up to ${CALLOUT_WORDS} words.`);
      return;
    }
    if (body.length < 2 || body.length > CALLOUT_CHARS) {
      setNotice("Comments need at least 2 characters.");
      return;
    }
    setPosting(true);
    const error = await social.publish({
      text: body,
      tokenId: token.tokenId,
      symbol: token.symbol,
      tokenName: token.name,
      logoUrl: token.logoUrl,
      positionSupra: supraPosition(token, coins),
    });
    setPosting(false);
    if (error) {
      setNotice(error);
      return;
    }
    setText("");
    setNotice("Posted for everyone.");
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col lg:flex-row">
      <div className="scroll min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 px-3 pt-2">
          <Link to="/markets" className="text-sm text-muted">
            Back
          </Link>
        </div>
        <section className="min-h-72 border-b border-line">
          <ChartPanel boot={boot} token={token} />
        </section>
        <div className="flex gap-4 px-4 pt-3">
          {(
            [
              ["callouts", "Callouts"],
              ["holders", "Holders"],
              ["about", "About"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "border-b-2 border-transparent pb-2 text-sm text-faint",
                tab === id && "border-buy font-semibold text-fg",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === "callouts" && token ? (
          <section className="px-3 py-3">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={CALLOUT_CHARS}
              rows={4}
              placeholder={`Comment on ${token.symbol}. Public, and it stays up.`}
              className="w-full resize-none rounded-2xl border border-line bg-panel px-3 py-2 text-sm outline-none"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className={cn("text-2xs", countWords(text) > CALLOUT_WORDS ? "text-sell" : "text-faint")}>
                {notice ?? `${countWords(text)}/${CALLOUT_WORDS} words. Posts stay public. Profit shows only when this wallet’s buy history is complete.`}
              </p>
              <button
                type="button"
                onClick={() => void publish()}
                disabled={posting || countWords(text) > CALLOUT_WORDS}
                className="h-8 rounded-full bg-buy px-3 text-xs font-semibold text-ink disabled:opacity-50"
              >
                {posting ? "Posting" : "Post"}
              </button>
            </div>
            <ul className="mt-2">
              {posts.map((post) => (
                <li key={post.id} className="border-b border-line py-3">
                  <div className="flex items-center gap-2">
                    <Link to="/u/$address" params={{ address: post.author }} className="flex min-w-0 items-center gap-2">
                      <Face avatar={post.avatar} address={post.author} />
                      <DisplayName name={post.name} address={post.author} className="text-sm font-semibold" />
                    </Link>
                    <span className="text-2xs text-faint">{age(post.createdAt)}</span>
                    <span className="ml-auto">
                      <FollowButton address={post.author} />
                    </span>
                  </div>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{post.text}</p>
                </li>
              ))}
              {!posts.length ? <li className="py-4 text-sm text-muted">No comments on this coin yet.</li> : null}
            </ul>
          </section>
        ) : null}
        {tab === "holders" && token ? (
          <section className="px-4 py-4 text-sm text-muted">
            <p>
              {holders != null
                ? `${fullNum(holders)} holders · ${fullNum(token.walletHolderCount)} wallets.`
                : "Holder count is not in the public index for this coin."}
            </p>
            <p className="mt-2 text-xs">Individual wallet rows are not in the public feed, so none are invented.</p>
          </section>
        ) : null}
        {tab === "about" && token ? (
          <section className="space-y-2 px-4 py-4 text-sm text-muted">
            <p>
              {token.name} ({token.symbol}) · {token.listing} · {token.venue === "index" ? "holder index" : token.venue === "dexlyn" ? "Dexlyn list" : token.venue === "both" ? "Dexlyn and the holder index" : "Atmos list"}
            </p>
            <p>{token.spotSupra ? `Dexlyn spot: ${token.spotSupra} SUPRA per token.` : "No Dexlyn uncorrelated-pool quote for this coin."}</p>
            <p className="text-xs">
              Candles are Dexlyn's public SUPRA pair. Buy and sell submit Dexlyn's CPMM coin swap when that pool exists. Fungible-asset-only coins have no coin entry here, so they stay view-only.
            </p>
          </section>
        ) : null}
        <section className="border-t border-line px-3 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setTradeOpen((open) => !open)}
            className="h-12 w-full rounded-full bg-buy text-sm font-semibold text-ink"
          >
            {tradeOpen ? "Hide trade" : "Buy / Sell"}
          </button>
          {tradeOpen ? <TradeTicket token={token} /> : null}
        </section>
      </div>
      <aside className="hidden min-h-0 w-[300px] shrink-0 border-l border-line lg:flex lg:flex-col">
        <TradeTicket token={token} />
      </aside>
    </div>
  );
}
