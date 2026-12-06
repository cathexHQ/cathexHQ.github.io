import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TokenMark } from "@/components/token-mark";
import { readWallet } from "@/lib/supra/bootstrap";
import { formatUsd } from "@/lib/supra/format";
import { markPortfolio, moveOf, type HistoryFrame } from "@/lib/supra/history";
import { hasBalance, holdingsOf, portfolioSupra, type Holding } from "@/lib/supra/portfolio";
import { useSupraHistory, useSupraUsd } from "@/lib/supra/price";
import type { ListedToken, WalletRead } from "@/lib/supra/types";

const FRAMES: HistoryFrame[] = ["1D", "1W", "1M", "ALL"];

function formatSupra(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 5 });
}

function formatPct(value: number) {
  return `${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

/** Read-only portfolio for any Supra address. Balances come from the chain. */
export function PortfolioView({ address, tokens }: { address: string; tokens: ListedToken[] }) {
  const price = useSupraUsd();
  const [frame, setFrame] = useState<HistoryFrame>("1D");
  const history = useSupraHistory(frame);
  const [read, setRead] = useState<WalletRead | null>(null);
  const [openHidden, setOpenHidden] = useState(false);

  useEffect(() => {
    let cancel = false;
    setRead(null);
    void readWallet({ data: { address } })
      .then((next) => {
        if (!cancel) setRead(next);
      })
      .catch(() => {
        if (!cancel) {
          setRead({
            ok: false,
            address,
            sequence: null,
            coins: [],
            atmos: null,
            error: "Could not read this wallet.",
          });
        }
      });
    return () => {
      cancel = true;
    };
  }, [address]);

  const connected = read?.ok === true;
  const holdings = holdingsOf(read?.coins ?? [], tokens, connected);
  const summary = connected ? portfolioSupra(holdings) : null;
  const marked = summary && summary.total > 0 ? markPortfolio(summary.total, history, price) : [];
  const move = moveOf(marked);
  const headline =
    summary == null ? null : price != null ? summary.total * price : marked.length ? marked[marked.length - 1]!.usd : null;
  const up = move != null && move.usd > 0;
  const down = move != null && move.usd < 0;
  const live = holdings.filter(hasBalance);
  const visible = live.filter((row) => !row.scam).sort((a, b) => compare(a, b));
  const parked = live.filter((row) => row.scam);

  return (
    <section className="mt-5">
      <p className="text-2xs text-faint">On-chain portfolio</p>
      <p className="num text-4xl font-bold tracking-tight">{headline == null ? "—" : formatUsd(headline)}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={up ? "num text-sm font-semibold text-[#3ddc97]" : down ? "num text-sm font-semibold text-sell" : "num text-sm font-semibold text-faint"}>
          {move ? formatUsd(move.usd, true) : "—"}
        </span>
        {move ? (
          <span className={up ? "num rounded-md bg-[#3ddc97]/15 px-1.5 py-0.5 text-xs font-semibold text-[#3ddc97]" : "num rounded-md bg-sell/15 px-1.5 py-0.5 text-xs font-semibold text-sell"}>
            {down ? "↓" : "↑"} {formatPct(move.pct)}
          </span>
        ) : null}
        <div className="ml-auto flex rounded-full bg-panel p-1 text-xs">
          {FRAMES.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setFrame(id)}
              className={frame === id ? "h-8 rounded-full bg-fg px-2.5 font-semibold text-ink" : "h-8 rounded-full px-2.5 text-faint"}
            >
              {id === "ALL" ? "All" : id}
            </button>
          ))}
        </div>
      </div>
      <p className="num mt-1 text-sm text-muted">{summary ? `${formatSupra(summary.total)} SUPRA` : read ? "No balance read" : "Reading wallet…"}</p>
      {summary && summary.total > 0 ? (
        marked.length >= 2 ? (
          <PriceLine values={marked.map((point) => point.usd)} up={up} />
        ) : (
          <p className="mt-3 text-sm text-muted">SUPRA price history is unavailable.</p>
        )
      ) : (
        <p className="mt-3 text-sm text-muted">{connected ? "No priced balance to chart yet." : "Balances appear when the chain answers."}</p>
      )}
      <p className="mt-2 text-2xs text-faint">
        On-chain coins, marked in USD with the Supra oracle SUPRA/USDT price. Not a trade profit.
        {summary && summary.unpriced > 0 ? " Coins without a Dexlyn price stay out of the total." : ""}
      </p>
      {read && !read.ok ? <p className="mt-2 text-sm text-sell">{read.error}</p> : null}
      <div className="mt-4 flex items-center gap-2 py-1">
        <span className="text-sm text-muted">Balance</span>
        <span className="num text-sm font-semibold">
          {summary ? `${formatSupra(summary.total)} SUPRA` : "—"}
          {headline != null ? ` · ${formatUsd(headline)}` : ""}
        </span>
      </div>
      <ul className="space-y-2">
        {visible.map((row) => (
          <HoldingRow key={row.coinType} row={row} price={price} />
        ))}
        {connected && !visible.length ? <li className="py-3 text-sm text-muted">No open balances.</li> : null}
      </ul>
      {parked.length ? (
        <div className="mt-3">
          <button type="button" onClick={() => setOpenHidden((open) => !open)} className="text-sm text-faint">
            Spam and hidden ({parked.length})
          </button>
          {openHidden ? (
            <ul className="mt-2 space-y-2">
              {parked.map((row) => (
                <HoldingRow key={row.coinType} row={row} price={price} />
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function compare(a: Holding, b: Holding) {
  if (a.supra == null && b.supra == null) return a.symbol.localeCompare(b.symbol);
  if (a.supra == null) return 1;
  if (b.supra == null) return -1;
  return b.supra - a.supra;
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
    <div className="relative mt-2 h-36">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full">
        {[25, 50, 75].map((y) => (
          <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#3a2c38" strokeWidth="0.35" strokeDasharray="0.5 1.1" />
        ))}
        <path d={d} fill="none" stroke={stroke} strokeWidth="1.7" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${last.x}%`, top: `${last.y}%`, background: stroke }} />
    </div>
  );
}

function HoldingRow({ row, price }: { row: Holding; price: number | null }) {
  const usd = row.supra == null || price == null ? null : row.supra * price;
  const body = (
    <>
      <TokenMark symbol={row.symbol} logoUrl={row.logoUrl} verified={row.verified} className="size-12 rounded-2xl" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{row.name}</span>
        <span className="num block truncate text-xs text-muted">
          {row.amount} {row.symbol}
          {row.native ? " · native" : ""}
        </span>
      </span>
      <span className="num shrink-0 text-sm font-semibold">{usd == null ? "—" : formatUsd(usd)}</span>
    </>
  );
  if (!row.tokenId) return <li className="flex items-center gap-3 rounded-2xl bg-panel px-3 py-2">{body}</li>;
  return (
    <li>
      <Link to="/trade" search={{ token: row.tokenId }} className="flex items-center gap-3 rounded-2xl bg-panel px-3 py-2">
        {body}
      </Link>
    </li>
  );
}
