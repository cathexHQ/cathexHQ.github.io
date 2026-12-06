import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Eye, Heart, ImagePlus, MessageCircle, MoreHorizontal, Repeat2, Upload, X } from "lucide-react";
import { CoinList } from "@/components/coin-list";
import { Face, age } from "@/components/face";
import { FollowButton } from "@/components/follow-button";
import { CalloutShare } from "@/components/callout-share";
import { TokenMark } from "@/components/token-mark";
import { DisplayName } from "@/components/verified-badge";
import { cn } from "@/lib/cn";
import { fitImageFile } from "@/lib/fit-image";
import type { PublicCallout } from "@/lib/social/api";
import { useSocial } from "@/lib/social/state";
import { compact, compactUsd, formatUnits, formatUsd, trimAmount } from "@/lib/supra/format";
import { isNativeCoin } from "@/lib/supra/contracts";
import { CALLOUT_CHARS, CALLOUT_WORDS, countWords } from "@/lib/social/text";
import { useCoinCost } from "@/lib/supra/cost";
import { useMarketCap, useSupraUsd } from "@/lib/supra/price";
import type { CoinBalance, ListedToken } from "@/lib/supra/types";
import { useWallet } from "@/lib/wallet";

type Feed = "callouts" | "following" | "people" | "desk";

export function Callouts({
  tokens,
  highlight = "",
  embedded = false,
  compose = false,
}: {
  tokens: ListedToken[];
  highlight?: string;
  embedded?: boolean;
  compose?: boolean;
}) {
  const social = useSocial();
  const wallet = useWallet();
  const [text, setText] = useState("");
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [feed, setFeed] = useState<Feed>("callouts");
  const [posting, setPosting] = useState(false);
  const [composing, setComposing] = useState(false);
  const [tokenId, setTokenId] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const coins = wallet.read?.ok ? wallet.read.coins : [];

  const threads = useMemo(() => {
    const replies = new Map<string, PublicCallout[]>();
    for (const post of social.callouts) {
      if (!post.parentId) continue;
      const list = replies.get(post.parentId) ?? [];
      list.push(post);
      replies.set(post.parentId, list);
    }
    for (const list of replies.values()) list.sort((a, b) => a.createdAt - b.createdAt);
    const followed = new Set(social.following.map((address) => address.toLowerCase()));
    const roots = social.callouts.filter((post) => !post.parentId);
    const visible = feed === "following" ? roots.filter((post) => followed.has(post.author.toLowerCase())) : roots;
    return visible.map((post) => ({ post, replies: replies.get(post.id) ?? [] }));
  }, [social.callouts, feed]);

  useEffect(() => {
    if (!highlight) return;
    document.getElementById(`callout-${highlight}`)?.scrollIntoView({ block: "center" });
  }, [highlight, threads.length]);

  useEffect(() => {
    if (compose) setComposing(true);
  }, [compose]);

  useEffect(() => {
    const fresh = social.callouts
      .map((post) => post.id)
      .filter((id) => {
        try {
          const key = `cathex.view.${id}`;
          if (sessionStorage.getItem(key)) return false;
          sessionStorage.setItem(key, "1");
          return true;
        } catch {
          return false;
        }
      })
      .slice(0, 12);
    if (fresh.length) void social.markSeen(fresh);
  }, [social.callouts, social.markSeen]);

  const picked = tokens.find((token) => token.tokenId === tokenId) ?? null;
  const position = supraPosition(picked, coins);
  const sharePost = shareId ? (social.callouts.find((item) => item.id === shareId) ?? null) : null;
  const shareToken = sharePost ? (tokens.find((item) => item.tokenId === sharePost.tokenId) ?? null) : null;
  const shareMc = useMarketCap(sharePost?.tokenId);

  function resetComposer() {
    setText("");
    setTokenId("");
    setReplyTo(null);
    setImage(null);
    setComposing(false);
  }

  async function publish() {
    const body = text.trim();
    if (!wallet.address) {
      setLocalNotice("Connect StarKey to call out. That publishes your profile.");
      return;
    }
    if (countWords(body) > CALLOUT_WORDS) {
      setLocalNotice(`Callouts can be up to ${CALLOUT_WORDS} words.`);
      return;
    }
    if (body.length < 2 || body.length > CALLOUT_CHARS) {
      setLocalNotice("Callouts need at least 2 characters.");
      return;
    }
    setPosting(true);
    const error = await social.publish({
      text: body,
      tokenId: replyTo ? null : picked?.tokenId,
      parentId: replyTo,
      image,
      symbol: replyTo ? null : picked?.symbol,
      tokenName: replyTo ? null : picked?.name,
      logoUrl: replyTo ? null : picked?.logoUrl,
      positionSupra: replyTo ? null : position,
    });
    setPosting(false);
    if (error) {
      setLocalNotice(error);
      return;
    }
    resetComposer();
    setLocalNotice(null);
  }

  async function onImage(file: File | undefined) {
    if (!file) return;
    try {
      const data = await fitImageFile(file, 720, 900, 0.62);
      if (data.length > 90_000) {
        setLocalNotice("That image is still too large. Try a smaller one.");
        return;
      }
      setImage(data);
      setLocalNotice(null);
    } catch (error) {
      setLocalNotice(error instanceof Error ? error.message : "Could not use that image.");
    }
  }

  async function copyLink(id: string) {
    const url = `${window.location.origin}/?post=${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setLocalNotice("Link copied.");
    } catch {
      setLocalNotice(url);
    }
    setMenu(null);
  }

  return (
    <div className="flex h-full min-h-0 w-full justify-center bg-bg">
      <div className={cn("flex h-full min-h-0 w-full flex-col", !embedded && "max-w-2xl")}>
        <div className="flex items-center gap-3 border-b border-line px-3">
          <div className="flex min-w-0 flex-1 gap-4 overflow-x-auto">
            {(
              [
                ["callouts", "Callouts"],
                ["following", "Following"],
                ["people", "People"],
                ["desk", "Desk"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFeed(id)}
                className={cn(
                  "shrink-0 border-b-2 border-transparent py-2 text-sm text-faint",
                  feed === id && "border-buy font-semibold text-fg",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Share"
            onClick={() => setShareId(threads[0]?.post.id ?? "")}
            className="grid size-8 shrink-0 place-items-center text-faint"
          >
            <Upload className="size-4" />
          </button>
        </div>
        <div className={cn("border-b border-line px-3 py-2", feed !== "callouts" && feed !== "following" && "hidden")}>
          {composing ? (
            <div className="rounded-md border border-line bg-panel px-3 py-3">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={CALLOUT_CHARS}
                rows={4}
                placeholder={replyTo ? "Follow up on this callout" : "Call out a Supra coin"}
                className="w-full resize-none bg-transparent text-sm outline-none"
              />
              {replyTo ? (
                <p className="text-2xs text-faint">Follow-up. It stays attached under the original post.</p>
              ) : (
                <label className="mt-2 block">
                  <span className="text-2xs uppercase tracking-wide text-faint">Coin</span>
                  <select
                    value={tokenId}
                    onChange={(event) => setTokenId(event.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-line bg-bg px-2 text-sm"
                  >
                    <option value="">No position card</option>
                    {tokens.map((token) => (
                      <option key={token.tokenId} value={token.tokenId}>
                        {token.symbol} · {token.kind === "native" ? "Native coin" : token.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {picked && !replyTo ? (
                <>
                  <PositionCard
                    symbol={picked.symbol}
                    tokenName={picked.name}
                    logoUrl={picked.logoUrl}
                    tokenId={picked.tokenId}
                    token={picked}
                    author={wallet.address}
                    className="bg-bg"
                  />
                  <p className="mt-2 text-2xs text-faint">
                    Position is this wallet’s live balance. Profit shows only when the full buy history for this coin is available.
                  </p>
                </>
              ) : null}
              {image ? (
                <div className="relative mt-2">
                  <img src={image} alt="" className="max-h-48 w-full rounded-md object-cover" />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => setImage(null)}
                    className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-bg/80"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : null}
              <div className="mt-3 flex items-center gap-2">
                <label className="grid size-9 cursor-pointer place-items-center rounded-full text-faint">
                  <ImagePlus className="size-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    suppressHydrationWarning
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      void onImage(file);
                    }}
                  />
                </label>
                <span className={cn("text-2xs", countWords(text) > CALLOUT_WORDS ? "text-sell" : "text-faint")}>
                  {countWords(text)}/{CALLOUT_WORDS} words
                </span>
                <button type="button" onClick={resetComposer} className="text-xs text-faint">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void publish()}
                  disabled={posting || countWords(text) > CALLOUT_WORDS}
                  className="ml-auto h-8 rounded-md bg-buy px-3 text-sm font-semibold text-ink disabled:opacity-50"
                >
                  {posting ? "Posting" : "Post"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setComposing(true)}
              className="flex h-9 w-full items-center gap-2 rounded-md border border-line bg-panel px-3 text-left text-sm text-faint"
            >
              New callout
            </button>
          )}
          {localNotice || social.notice ? <p className="mt-2 text-2xs text-faint">{localNotice ?? social.notice}</p> : null}
        </div>
        <div className="scroll min-h-0 flex-1 overflow-y-auto">
          {feed === "people" ? (
            <ul>
              {social.people.map((person) => (
                <li key={person.address} className="flex items-center gap-2 border-b border-line px-3 py-3">
                  <Link to="/u/$address" params={{ address: person.address }} className="flex min-w-0 flex-1 items-center gap-2">
                    <Face avatar={person.avatar} address={person.address} />
                    <span className="min-w-0">
                      <DisplayName name={person.name} address={person.address} className="block truncate text-sm font-semibold" />
                      <span className="block truncate text-2xs text-muted">{person.bio || `${person.followers} followers`}</span>
                    </span>
                  </Link>
                  <FollowButton address={person.address} />
                </li>
              ))}
              {!social.people.length ? <li className="px-3 py-6 text-sm text-muted">No CATHEX profiles yet.</li> : null}
            </ul>
          ) : feed === "desk" ? (
            <CoinList tokens={tokens} counts={new Map()} empty="No coins on the desk." />
          ) : !social.loaded ? (
            <p className="px-3 py-6 text-sm text-muted">Loading callouts…</p>
          ) : !threads.length ? (
            <p className="px-3 py-6 text-sm text-muted">No callouts yet. Connect StarKey and post a Supra coin.</p>
          ) : (
            threads.map(({ post, replies }) => (
              <article key={post.id} id={`callout-${post.id}`} className="border-b border-line px-3 py-3">
                <ThreadPost
                  post={post}
                  tokens={tokens}
                  connected={replies.length > 0}
                  menu={menu === post.id}
                  onMenu={() => setMenu((current) => (current === post.id ? null : post.id))}
                  onShare={() => {
                    setMenu(null);
                    setShareId(post.id);
                  }}
                  onCopy={() => void copyLink(post.id)}
                  onReply={() => {
                    setReplyTo(post.id);
                    setComposing(true);
                    setMenu(null);
                  }}
                  onDelete={() => {
                    setMenu(null);
                    void social.removeCallout(post.id);
                  }}
                />
                {replies.map((reply, index) => (
                  <div key={reply.id} id={`callout-${reply.id}`} className="mt-2">
                    <ThreadPost
                      post={reply}
                      tokens={tokens}
                      connected={index < replies.length - 1}
                      menu={menu === reply.id}
                      onMenu={() => setMenu((current) => (current === reply.id ? null : reply.id))}
                      onShare={() => {
                        setMenu(null);
                        setShareId(reply.id);
                      }}
                      onCopy={() => void copyLink(reply.id)}
                      onReply={() => {
                        setReplyTo(post.id);
                        setComposing(true);
                      }}
                      onDelete={() => {
                        setMenu(null);
                        void social.removeCallout(reply.id);
                      }}
                    />
                  </div>
                ))}
              </article>
            ))
          )}
        </div>
      </div>
      <CalloutShare
        open={shareId != null}
        onClose={() => setShareId(null)}
        post={sharePost}
        token={shareToken}
        mcUsd={shareMc}
      />
    </div>
  );
}

function ThreadPost({
  post,
  tokens,
  connected,
  menu,
  onMenu,
  onShare,
  onCopy,
  onReply,
  onDelete,
}: {
  post: PublicCallout;
  tokens: ListedToken[];
  connected: boolean;
  menu: boolean;
  onMenu: () => void;
  onShare: () => void;
  onCopy: () => void;
  onReply: () => void;
  onDelete: () => void;
}) {
  const social = useSocial();
  const wallet = useWallet();
  const [busy, setBusy] = useState<"like" | "repost" | null>(null);
  const token = tokens.find((item) => item.tokenId === post.tokenId);
  const mc = useMarketCap(post.symbol ? token?.tokenId : null);

  return (
    <div className="flex gap-2">
      <div className="flex w-9 shrink-0 flex-col items-center">
        <Link to="/u/$address" params={{ address: post.author }}>
          <Face avatar={post.avatar} address={post.author} />
        </Link>
        {connected ? <div className="mt-1 w-px flex-1 bg-line" /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-1.5">
          <Link to="/u/$address" params={{ address: post.author }} className="min-w-0 truncate text-sm font-semibold">
            <DisplayName name={post.name} address={post.author} />
          </Link>
          <span className="shrink-0 text-xs text-faint">· {age(post.createdAt)}</span>
          <span className="relative ml-auto flex shrink-0 items-center">
            <button type="button" aria-label="More" onClick={onMenu} className="grid size-7 place-items-center text-faint">
              <MoreHorizontal className="size-4" />
            </button>
            <button type="button" aria-label="Share" onClick={onShare} className="grid size-7 place-items-center text-faint">
              <Upload className="size-4" />
            </button>
            {menu ? (
              <div className="absolute top-7 right-0 z-10 w-36 rounded-md border border-line bg-panel py-1 text-sm">
                <button type="button" onClick={onCopy} className="block w-full px-3 py-2 text-left">
                  Copy link
                </button>
                {wallet.address && post.author.toLowerCase() === wallet.address.toLowerCase() ? (
                  <button type="button" onClick={onDelete} className="block w-full px-3 py-2 text-left text-sell">
                    Delete
                  </button>
                ) : null}
                <Link to="/u/$address" params={{ address: post.author }} className="block px-3 py-2">
                  View profile
                </Link>
              </div>
            ) : null}
          </span>
        </header>
        <p className="mt-1 text-sm leading-snug whitespace-pre-wrap">{post.text}</p>
        {post.symbol ? (
          <PositionCard
            symbol={post.symbol}
            tokenName={post.tokenName}
            logoUrl={post.logoUrl}
            tokenId={post.tokenId}
            token={token ?? null}
            author={post.author}
          />
        ) : null}
        {post.image ? <img src={post.image} alt="" className="mt-2 max-h-80 w-full rounded-md object-cover" /> : null}
        <div className="mt-2 flex items-center gap-3 overflow-x-auto text-xs text-muted">
          <button
            type="button"
            disabled={busy === "like"}
            onClick={() => {
              setBusy("like");
              void social.toggleLike(post.id).finally(() => setBusy(null));
            }}
            className="inline-flex shrink-0 items-center gap-1"
          >
            <Heart className={cn("size-3.5", post.liked && "fill-sell text-sell")} />
            {post.likes > 0 ? compact(post.likes) : null}
          </button>
          <button
            type="button"
            disabled={busy === "repost"}
            onClick={() => {
              setBusy("repost");
              void social.toggleRepost(post.id).finally(() => setBusy(null));
            }}
            className={cn("inline-flex shrink-0 items-center gap-1", post.reposted && "text-cyan")}
          >
            <Repeat2 className="size-3.5" />
            {post.reposts > 0 ? compact(post.reposts) : null}
          </button>
          <button type="button" onClick={onReply} className="inline-flex shrink-0 items-center gap-1">
            <MessageCircle className="size-3.5" />
            {post.replies > 0 ? compact(post.replies) : null}
          </button>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Eye className="size-3.5" />
            {compact(post.views)}
          </span>
          {post.symbol ? <span className="ml-auto shrink-0 font-semibold text-cyan">{mc != null ? `${compactUsd(mc)} MC` : "— MC"}</span> : null}
        </div>
      </div>
    </div>
  );
}

function formatPct(pct: number) {
  const abs = Math.abs(pct);
  const digits = abs >= 100 ? 0 : 1;
  const text = abs.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  if (pct > 0) return `+${text}%`;
  if (pct < 0) return `-${text}%`;
  return "0%";
}

function PositionCard({
  symbol,
  tokenName,
  logoUrl,
  tokenId,
  token,
  author,
  className,
}: {
  symbol: string;
  tokenName: string | null;
  logoUrl: string | null;
  tokenId: string | null;
  token: ListedToken | null;
  author: string | null;
  className?: string;
}) {
  const price = useSupraUsd();
  const decimals = token?.decimals ?? 0;
  const asset = token && author && !isNativeCoin(token.coinType) && decimals > 0 ? token.faMetadata : null;
  const cost = useCoinCost(asset, author, decimals);
  const spot = !token ? NaN : isNativeCoin(token.coinType) ? 1 : token.spotSupra == null ? NaN : Number(token.spotSupra);
  const marked =
    cost && cost.positionTokens > 0 && price != null && Number.isFinite(spot) && spot > 0 ? cost.positionTokens * spot * price : null;
  const openProfit =
    marked != null && cost && cost.complete && cost.buys > 0 && cost.costBasisUsd > 0
      ? { usd: marked - cost.costBasisUsd, pct: ((marked - cost.costBasisUsd) / cost.costBasisUsd) * 100 }
      : null;
  const realized =
    cost && cost.complete && cost.buys > 0 && cost.sells > 0 && cost.positionTokens <= 1e-8 && Number.isFinite(cost.realizedUsd)
      ? cost.realizedUsd
      : null;
  const closed = realized != null;
  const profitText = openProfit ? `${formatUsd(openProfit.usd, true)} (${formatPct(openProfit.pct)})` : realized != null ? formatUsd(realized, true) : "—";
  const profitClass = openProfit
    ? openProfit.usd > 0
      ? "text-buy"
      : openProfit.usd < 0
        ? "text-sell"
        : "text-fg"
    : realized != null
      ? realized > 0
        ? "text-buy"
        : realized < 0
          ? "text-sell"
          : "text-fg"
      : "text-faint";
  const shell = cn("mt-2 block rounded-md border border-line bg-panel px-2.5 py-2", className);
  const body = (
    <div className="flex items-center gap-2">
      <TokenMark symbol={symbol} logoUrl={logoUrl} className="!size-8 !rounded-md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">{symbol}</p>
        <p className="truncate text-2xs text-muted">{tokenName || "Supra coin"}</p>
      </div>
      <div className="text-right">
        <p className="text-2xs text-faint">Position</p>
        <p className="num text-xs font-semibold">{closed ? "Closed" : marked != null ? formatUsd(marked) : "—"}</p>
      </div>
      <div className="min-w-16 text-right">
        <p className="text-2xs text-faint">Profit</p>
        <p
          className={cn("num text-xs font-semibold", profitClass)}
          title={
            openProfit || realized != null
              ? "Indexed Suprage buys for the wallet that posted this callout."
              : "Profit stays blank until that wallet’s full buy history for the coin is available."
          }
        >
          {openProfit ? (
            <>
              <span className="block">{formatUsd(openProfit.usd, true)}</span>
              <span className="block text-2xs">{formatPct(openProfit.pct)}</span>
            </>
          ) : (
            profitText
          )}
        </p>
      </div>
    </div>
  );
  if (tokenId) {
    return (
      <Link to="/trade" search={{ token: tokenId }} className={shell}>
        {body}
      </Link>
    );
  }
  return <div className={shell}>{body}</div>;
}

export function supraPosition(token: ListedToken | null, coins: CoinBalance[]) {
  if (!token?.coinType || token.decimals == null) return null;
  const coin = coins.find((item) => (isNativeCoin(token.coinType) ? isNativeCoin(item.coinType) : item.coinType === token.coinType));
  if (!coin) return null;
  const balance = Number(formatUnits(coin.raw, token.decimals));
  const spot = isNativeCoin(token.coinType) ? 1 : token.spotSupra == null ? NaN : Number(token.spotSupra);
  if (!Number.isFinite(balance) || !Number.isFinite(spot) || balance <= 0 || spot <= 0) return null;
  const value = balance * spot;
  if (!Number.isFinite(value) || value <= 0) return null;
  const text = trimAmount(value.toFixed(6));
  return /^\d+(\.\d{1,6})?$/.test(text) ? text : null;
}
