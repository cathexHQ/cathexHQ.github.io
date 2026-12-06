import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { age } from "@/components/face";
import { PhotoSheet } from "@/components/photo-sheet";
import { ProfileForm } from "@/components/profile-form";
import { CatMark, TokenMark } from "@/components/token-mark";
import { VerifiedBadge } from "@/components/verified-badge";
import { cn } from "@/lib/cn";
import { useSocial } from "@/lib/social/state";
import { isNativeCoin, supraMainnet } from "@/lib/supra/contracts";
import { formatUnits, formatUsd, shortAddr } from "@/lib/supra/format";
import { markPortfolio, moveOf, type HistoryFrame } from "@/lib/supra/history";
import { hasBalance, holdingsOf, portfolioSupra, type Holding } from "@/lib/supra/portfolio";
import { useSupraHistory, useSupraUsd } from "@/lib/supra/price";
import { EMPTY_LOOK, useUi } from "@/lib/ui-state";
import { useWallet } from "@/lib/wallet";

const root = getRouteApi("__root__");
const PREFS_KEY = "cathex.portfolio-prefs";
const FRAMES: HistoryFrame[] = ["1D", "1W", "1M", "ALL"];

export const Route = createFileRoute("/portfolio")({
  component: WalletPage,
});

function readPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") as { hidden?: unknown; shown?: unknown };
    const list = (value: unknown) => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : []);
    return { hidden: list(raw.hidden), shown: list(raw.shown) };
  } catch {
    return { hidden: [] as string[], shown: [] as string[] };
  }
}

function formatSupra(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 5 });
}

function formatPct(value: number) {
  return `${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function WalletPage() {
  const boot = root.useLoaderData();
  const wallet = useWallet();
  const ui = useUi();
  const social = useSocial();
  const [copied, setCopied] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [frame, setFrame] = useState<HistoryFrame>("1D");
  const [sortDesc, setSortDesc] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [fund, setFund] = useState<"deposit" | "receive" | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const [prefsReady, setPrefsReady] = useState(false);
  const [holdTab, setHoldTab] = useState<"open" | "coins">("open");
  const coins = wallet.read?.ok ? wallet.read.coins : [];
  const supra = coins.find((coin) => isNativeCoin(coin.coinType));
  const supraText = wallet.read?.ok ? (supra ? formatUnits(supra.raw, supraMainnet.native.decimals) : "0") : null;
  const price = useSupraUsd();
  const history = useSupraHistory(frame);
  const connected = wallet.read?.ok === true;
  const holdings = holdingsOf(coins, boot.tokens, connected);
  const summary = connected ? portfolioSupra(holdings) : null;
  const marked = summary && summary.total > 0 ? markPortfolio(summary.total, history, price) : [];
  const move = moveOf(marked);
  const headline = summary == null ? null : price != null ? summary.total * price : marked.length ? marked[marked.length - 1]!.usd : null;
  const up = move != null && move.usd > 0;
  const down = move != null && move.usd < 0;
  const lookKey = wallet.address?.toLowerCase() ?? "device";
  const mine = social.me && social.me.address === lookKey ? social.me : null;
  const look = mine ?? ui.looks[lookKey] ?? EMPTY_LOOK;
  const name = look.name || wallet.read?.atmos?.username || (wallet.address ? shortAddr(wallet.address) : "CATHEX");
  const replies = wallet.address ? social.callouts.filter((post) => post.author.toLowerCase() === wallet.address?.toLowerCase() && !post.parentId) : [];

  useEffect(() => {
    const prefs = readPrefs();
    setHidden(prefs.hidden);
    setShown(prefs.shown);
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    localStorage.setItem(PREFS_KEY, JSON.stringify({ hidden, shown }));
  }, [hidden, shown, prefsReady]);

  function parked(row: Holding) {
    if (hidden.includes(row.coinType)) return true;
    return row.scam && !shown.includes(row.coinType);
  }

  function toggleHide(row: Holding, hide: boolean) {
    if (hide) {
      setHidden((current) => (current.includes(row.coinType) ? current : [...current, row.coinType]));
      setShown((current) => current.filter((item) => item !== row.coinType));
      return;
    }
    setHidden((current) => current.filter((item) => item !== row.coinType));
    if (row.scam) setShown((current) => (current.includes(row.coinType) ? current : [...current, row.coinType]));
  }

  const openRows = holdings.filter((row) => hasBalance(row) && !parked(row)).sort((a, b) => compareHoldings(a, b, sortDesc));
  const parkedRows = holdings.filter((row) => hasBalance(row) && parked(row));

  async function copyAddress() {
    if (!wallet.address) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  async function commitAvatar(avatar: string | null) {
    const next = { name: look.name, bio: look.bio, avatar, banner: look.banner };
    ui.setLook(lookKey, next);
    if (wallet.address) await social.saveLook(next);
  }

  return (
    <div className="scroll mx-auto h-full min-h-0 w-full max-w-3xl overflow-y-auto">
      {photoOpen ? (
        <PhotoSheet avatar={look.avatar} connected={Boolean(wallet.address)} onClose={() => setPhotoOpen(false)} onCommit={commitAvatar} />
      ) : null}
      <aside className="border-b border-line p-4">
        <button type="button" onClick={() => setPhotoOpen(true)} className="mx-auto block">
          {look.avatar ? (
            <img src={look.avatar} alt="" className="size-24 rounded-full object-cover" />
          ) : (
            <CatMark className="size-24" />
          )}
        </button>
        <div className="mt-3 flex items-center justify-center gap-1">
          <h1 className="truncate text-lg font-semibold">{name}</h1>
          {wallet.address ? <VerifiedBadge address={wallet.address} /> : null}
        </div>
        <p className="mt-2 text-center text-xs text-muted">{look.bio || "Supra wallet"}</p>
        <p className="mt-3 text-center text-xs text-muted">
          <span className="font-semibold text-fg">{mine?.followers ?? 0}</span> Followers
          <span className="ml-3 font-semibold text-fg">{mine?.following ?? social.following.length}</span> Following
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setEditing((open) => !open)} className="h-9 rounded-md border border-line text-xs">
            {editing ? "Close" : "Edit profile"}
          </button>
          <button
            type="button"
            onClick={() => void (wallet.address ? setFund("deposit") : wallet.connect())}
            className="h-9 rounded-md bg-fg text-xs font-semibold text-ink"
          >
            {wallet.address ? "Deposit" : "Connect"}
          </button>
        </div>
        {editing ? <ProfileForm lookKey={lookKey} /> : null}
        <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-faint">SUPRA</dt>
            <dd className="num">{supraText ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-faint">Leaderboard</dt>
            <dd className="text-faint">Not published</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-faint">Rewards</dt>
            <dd className="text-faint">Not on this chain</dd>
          </div>
        </dl>
        {wallet.address ? (
          <button type="button" onClick={() => void copyAddress()} className="num mt-3 break-all text-left text-2xs text-faint">
            {copied ? "Copied" : wallet.address}
          </button>
        ) : null}
        {fund && wallet.address ? (
          <div className="mt-3 rounded-md border border-line p-3">
            <p className="text-xs font-semibold">Deposit SUPRA</p>
            <p className="mt-1 text-2xs text-muted">Send SUPRA on Supra mainnet. CATHEX does not hold the funds.</p>
            <button type="button" onClick={() => void copyAddress()} className="mt-2 h-8 rounded-md bg-buy px-3 text-xs font-semibold text-ink">
              {copied ? "Copied" : "Copy address"}
            </button>
          </div>
        ) : null}
      </aside>
      <div className="min-w-0 px-4 py-4">
        <p className="text-xs text-faint">Portfolio value</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="num text-3xl font-bold">{headline == null ? "—" : formatUsd(headline)}</p>
            <p className={cn("num mt-1 text-xs", up && "text-buy", down && "text-sell", !up && !down && "text-faint")}>
              {move ? `${formatUsd(move.usd, true)} ${down ? "↓" : "↑"} ${formatPct(move.pct)}` : "—"}
              <span className="ml-2 text-muted">{summary ? `Balance ${formatSupra(summary.total)} SUPRA` : "Connect StarKey"}</span>
            </p>
          </div>
          <div className="flex rounded-md bg-panel p-0.5 text-xs">
            {FRAMES.map((id) => (
              <button key={id} type="button" onClick={() => setFrame(id)} className={cn("h-7 rounded px-2", frame === id ? "bg-buy/20 font-semibold text-buy" : "text-faint")}>
                {id === "ALL" ? "All" : id}
              </button>
            ))}
          </div>
        </div>
        {summary && summary.total > 0 && marked.length >= 2 ? (
          <PriceLine values={marked.map((point) => point.usd)} up={up} />
        ) : (
          <p className="mt-4 text-sm text-muted">{connected ? "No priced balance to chart yet." : "The chart appears after StarKey reads a balance."}</p>
        )}
        <p className="mt-2 text-2xs text-faint">Marked with the Supra oracle SUPRA/USDT price when that feed is fresh. Not a trade profit.</p>
        <div className="mt-4 flex gap-4 border-b border-line text-sm">
          {(
            [
              ["open", "Open"],
              ["coins", "Coins"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setHoldTab(id)} className={cn("border-b-2 border-transparent pb-2 text-faint", holdTab === id && "border-fg font-semibold text-fg")}>
              {label}
            </button>
          ))}
          <button type="button" onClick={() => setSortDesc((value) => !value)} className="ml-auto text-xs text-faint">
            Sort by size {sortDesc ? "↓" : "↑"}
          </button>
        </div>
        <ul className="mt-2">
          {(holdTab === "coins" ? holdings.filter(hasBalance) : openRows).map((row) => (
            <HoldingRow key={row.coinType} row={row} price={price} onHide={() => toggleHide(row, !parked(row))} hidden={parked(row)} />
          ))}
          {connected && !openRows.length ? <li className="py-4 text-sm text-muted">No open balances.</li> : null}
          {!connected ? <li className="py-4 text-sm text-muted">Connect StarKey to read this wallet.</li> : null}
        </ul>
        {parkedRows.length ? (
          <button type="button" onClick={() => setDrawer((open) => !open)} className="mt-3 flex items-center gap-1 text-xs text-faint">
            Spam and hidden {parkedRows.length}
            <ChevronDown className={cn("size-3", drawer && "rotate-180")} />
          </button>
        ) : null}
        {drawer
          ? parkedRows.map((row) => <HoldingRow key={row.coinType} row={row} price={price} onHide={() => toggleHide(row, false)} hidden />)
          : null}
        <div className="mt-4 xl:hidden">
          <button type="button" onClick={() => void (wallet.address ? setFund("deposit") : wallet.connect())} className="h-10 rounded-md bg-buy px-4 text-sm font-semibold text-ink">
            {wallet.address ? "Deposit" : "Connect"}
          </button>
          {wallet.address ? (
            <button type="button" onClick={() => void copyAddress()} className="ml-2 text-xs text-faint">
              <Copy className="inline size-3" /> {copied ? "Copied" : shortAddr(wallet.address)}
            </button>
          ) : null}
        </div>
      </div>
      <aside className="hidden">
        <div className="flex gap-4 border-b border-line px-3 text-sm">
          <span className="border-b-2 border-buy py-2 font-semibold">Callouts</span>
          <span className="py-2 text-faint">Replies</span>
        </div>
        <ul>
          {replies.map((post) => (
            <li key={post.id} className="border-b border-line px-3 py-3">
              <p className="text-xs text-faint">{age(post.createdAt)}</p>
              <p className="mt-1 text-sm whitespace-pre-wrap">{post.text}</p>
              {post.symbol ? <p className="mt-1 text-xs text-muted">{post.symbol}</p> : null}
            </li>
          ))}
          {!replies.length ? <li className="px-3 py-6 text-sm text-muted">No callouts from this wallet.</li> : null}
        </ul>
      </aside>
    </div>
  );
}

function compareHoldings(a: Holding, b: Holding, desc: boolean) {
  if (a.supra == null && b.supra == null) return a.symbol.localeCompare(b.symbol);
  if (a.supra == null) return 1;
  if (b.supra == null) return -1;
  return desc ? b.supra - a.supra : a.supra - b.supra;
}

function PriceLine({ values, up }: { values: number[]; up: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = values.map((value, index) => ({
    x: (index / (values.length - 1)) * 100,
    y: ((max - value) / span) * 100,
  }));
  const d = coords.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const last = coords[coords.length - 1]!;
  const stroke = up ? "#3ddc97" : "#ff5b6e";
  return (
    <div className="relative mt-3 h-40">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full">
        <path d={d} fill="none" stroke={stroke} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${last.x}%`, top: `${last.y}%`, background: stroke }} />
    </div>
  );
}

function HoldingRow({ row, price, onHide, hidden }: { row: Holding; price: number | null; onHide: () => void; hidden?: boolean }) {
  const usd = row.supra == null || price == null ? null : row.supra * price;
  return (
    <li className="flex items-center gap-2 border-b border-line py-2">
      {row.tokenId ? (
        <Link to="/trade" search={{ token: row.tokenId }} className="flex min-w-0 flex-1 items-center gap-2">
          <TokenMark symbol={row.symbol} logoUrl={row.logoUrl} className="!size-8 !rounded-md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{row.name}</span>
            <span className="num block truncate text-2xs text-faint">
              {row.amount} {row.symbol}
            </span>
          </span>
          <span className="num text-sm font-semibold">{usd == null ? "—" : formatUsd(usd)}</span>
        </Link>
      ) : (
        <span className="min-w-0 flex-1 text-sm">{row.symbol}</span>
      )}
      <button type="button" aria-label={hidden ? "Show coin" : "Hide coin"} onClick={onHide} className="grid size-8 place-items-center text-faint">
        {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
    </li>
  );
}
