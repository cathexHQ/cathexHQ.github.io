import { useEffect, useMemo, useState } from "react";
import { quoteDexlyn } from "@/lib/supra/bootstrap";
import { supraMainnet, isNativeCoin } from "@/lib/supra/contracts";
import { formatUnits, parseUnits, rawToPercent, trimAmount } from "@/lib/supra/format";
import { useUi } from "@/lib/ui-state";
import { useWallet } from "@/lib/wallet";
import type { ListedToken } from "@/lib/supra/types";

const TABS = ["Market", "Limit", "Stop", "Take profit", "DCA"] as const;
const PERCENTS = [25, 50, 75, 100] as const;

export function TradeTicket({ token }: { token: ListedToken | null }) {
  const ui = useUi();
  const wallet = useWallet();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Market");
  const [amount, setAmount] = useState("");
  const [review, setReview] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [quote, setQuote] = useState<{ amountOut: string | null; error: string | null } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const supra = wallet.read?.coins.find((coin) => isNativeCoin(coin.coinType));
  const held = token?.coinType
    ? wallet.read?.coins.find((coin) =>
        isNativeCoin(token.coinType) ? isNativeCoin(coin.coinType) : coin.coinType === token.coinType,
      )
    : undefined;
  const balanceRaw = side === "buy" ? supra?.raw : held?.raw;
  const balanceDecimals = side === "buy" ? supraMainnet.native.decimals : (token?.decimals ?? 0);
  const outDecimals = side === "buy" ? (token?.decimals ?? 0) : supraMainnet.native.decimals;
  const balanceLabel =
    balanceRaw && wallet.read?.ok ? formatUnits(balanceRaw, balanceDecimals) : null;

  const parsed = useMemo(() => {
    if (!amount) return null;
    return parseUnits(amount, balanceDecimals);
  }, [amount, balanceDecimals]);

  const coinIn = side === "buy" ? supraMainnet.native.coinType : token?.coinType ?? null;
  const coinOut = side === "buy" ? token?.coinType ?? null : supraMainnet.native.coinType;
  const tradable = Boolean(
    token && !isNativeCoin(token.coinType) && token.listing !== "scam" && token.coinType && coinIn && coinOut,
  );

  useEffect(() => {
    if (!tradable || !parsed || parsed === 0n || !coinIn || !coinOut) {
      setQuote(null);
      setQuoting(false);
      return;
    }
    let dead = false;
    setQuoting(true);
    const timer = window.setTimeout(() => {
      void quoteDexlyn({ data: { coinIn, coinOut, amountIn: parsed.toString() } })
        .then((result) => {
          if (!dead) setQuote(result);
        })
        .catch((error: unknown) => {
          if (!dead) {
            setQuote({
              amountOut: null,
              error: error instanceof Error ? error.message : "Quote failed",
            });
          }
        })
        .finally(() => {
          if (!dead) setQuoting(false);
        });
    }, 280);
    return () => {
      dead = true;
      window.clearTimeout(timer);
    };
  }, [tradable, parsed, coinIn, coinOut]);

  const minOut = useMemo(() => {
    if (!quote?.amountOut || !/^\d+$/.test(quote.amountOut)) return null;
    const bps = BigInt(Math.round(ui.slippage * 100));
    if (bps < 0n || bps >= 10_000n) return null;
    const min = (BigInt(quote.amountOut) * (10_000n - bps)) / 10_000n;
    return min > 0n ? min : null;
  }, [quote, ui.slippage]);

  function applyPercent(percent: number) {
    if (!balanceRaw) return;
    const raw = rawToPercent(balanceRaw, percent);
    if (!raw) return;
    const human = formatUnits(raw, balanceDecimals);
    if (human) setAmount(human);
  }

  function impactLabel() {
    if (!quote?.amountOut || !token?.spotSupra || !parsed) return "—";
    const spot = Number(token.spotSupra);
    const paid = Number(formatUnits(parsed.toString(), balanceDecimals));
    const got = Number(formatUnits(quote.amountOut, outDecimals));
    if (!Number.isFinite(spot) || spot <= 0 || !paid || !got) return "—";
    const expected = side === "buy" ? paid / spot : paid * spot;
    if (expected <= 0) return "—";
    const pct = ((expected - got) / expected) * 100;
    return Number.isFinite(pct) ? `${pct.toFixed(2)}%` : "—";
  }

  const outLabel = quote?.amountOut ? trimAmount(formatUnits(quote.amountOut, outDecimals) ?? "") : null;
  const minLabel = minOut ? trimAmount(formatUnits(minOut.toString(), outDecimals) ?? "") : null;
  const outSymbol = side === "buy" ? token?.symbol : "SUPRA";
  const blockReason = !token
    ? "Pick a coin."
    : token.listing === "scam"
      ? "This listing is marked scam. CATHEX will not swap it."
      : isNativeCoin(token.coinType)
      ? "SUPRA is what you pay with. Pick another coin to swap."
      : !token.coinType
        ? "This asset is a fungible asset. Dexlyn's coin swap cannot spend it, so nothing is submitted."
        : null;

  async function confirm() {
    if (!coinIn || !coinOut || !parsed || !minOut) return;
    setSubmitting(true);
    setTxError(null);
    setTxHash(null);
    try {
      const hash = await wallet.sendSwap({
        coinIn,
        coinOut,
        amountIn: parsed.toString(),
        minOut: minOut.toString(),
      });
      setTxHash(hash);
      void wallet.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : error && typeof error === "object" && "message" in error
            ? String((error as { message: unknown }).message)
            : "StarKey rejected the swap.";
      setTxError(message);
    } finally {
      setSubmitting(false);
    }
  }

  function closeReview() {
    setReview(false);
    setTxHash(null);
    setTxError(null);
  }

  const advanced = tab !== "Market";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex gap-1 overflow-x-auto border-b border-line p-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`h-7 rounded-sm px-2 text-2xs ${tab === item ? "bg-panel-2 text-fg" : "text-muted"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 p-2">
        <button
          type="button"
          onClick={() => setSide("buy")}
          className={`h-9 rounded-md text-sm font-semibold ${side === "buy" ? "bg-buy text-bg" : "border border-line text-muted"}`}
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => setSide("sell")}
          className={`h-9 rounded-md text-sm font-semibold ${side === "sell" ? "bg-sell text-bg" : "border border-line text-muted"}`}
        >
          Sell
        </button>
      </div>
      {advanced ? (
        <div className="mx-2 rounded-md border border-line bg-panel-2 p-3 text-sm text-muted">
          <p className="font-semibold text-fg">{tab} is not live.</p>
          <p className="mt-1">
            Status: not yet supported. There is no verified on-chain automation or disclosed keeper. CATHEX will
            not store this order and pretend it is working.
          </p>
        </div>
      ) : (
        <div className="scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-2 pb-3">
          <label className="block">
            <span className="text-2xs uppercase tracking-wide text-faint">
              {side === "buy" ? "Pay SUPRA" : `Sell ${token?.symbol ?? "token"}`}
            </span>
            <input
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              className="num mt-1 h-11 w-full rounded-md border border-line bg-bg px-3 text-lg outline-none"
            />
          </label>
          <div className="grid grid-cols-4 gap-1">
            {PERCENTS.map((percent) => (
              <button
                key={percent}
                type="button"
                disabled={!balanceRaw}
                onClick={() => applyPercent(percent)}
                className="h-8 rounded-md border border-line text-xs text-muted disabled:opacity-40"
              >
                {percent}%
              </button>
            ))}
          </div>
          <p className="text-2xs text-muted">
            Balance:{" "}
            {wallet.status !== "connected"
              ? "connect StarKey"
              : wallet.reading
                ? "reading chain"
                : !wallet.read?.ok
                  ? "unavailable"
                  : balanceLabel == null
                    ? side === "sell" && token && !token.coinType
                      ? "fungible-asset balance is not decoded"
                      : "0"
                    : `${balanceLabel} ${side === "buy" ? "SUPRA" : token?.symbol}`}
          </p>
          <dl className="space-y-1.5 rounded-md border border-line p-2 text-xs">
            <Row
              label="Estimated out"
              value={
                quoting ? "Quoting Dexlyn…" : outLabel ? `${outLabel} ${outSymbol}` : (quote?.error ?? "Enter an amount")
              }
            />
            <Row label="Price impact" value={impactLabel()} />
            <Row label="Minimum received" value={minLabel ? `${minLabel} ${outSymbol}` : "—"} />
            <Row label="Slippage" value={`${ui.slippage}%`} />
            <Row label="Network fee" value="SUPRA, set in StarKey" />
          </dl>
          {blockReason ? <p className="text-xs text-muted">{blockReason}</p> : null}
          {wallet.status !== "connected" ? (
            <button
              type="button"
              onClick={() => void wallet.connect()}
              className="h-11 w-full rounded-md bg-buy text-sm font-semibold text-bg"
            >
              Connect wallet to trade
            </button>
          ) : !wallet.chainOk ? (
            <button
              type="button"
              onClick={() => void wallet.switchMainnet()}
              className="h-11 w-full rounded-md bg-buy text-sm font-semibold text-bg"
            >
              Switch to Supra mainnet
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTxHash(null);
                setTxError(null);
                setReview(true);
              }}
              disabled={!tradable || !parsed || parsed === 0n || !minOut || quoting}
              className={`h-11 w-full rounded-md text-sm font-semibold text-bg disabled:opacity-40 ${side === "sell" ? "bg-sell" : "bg-buy"}`}
            >
              Review transaction
            </button>
          )}
          {wallet.error ? <p className="text-xs text-sell">{wallet.error}</p> : null}
          {wallet.status === "missing" ? (
            <button
              type="button"
              onClick={() => window.open(window.location.href, "_blank", "noopener")}
              className="h-10 w-full rounded-md border border-line text-xs"
            >
              Open in a browser tab
            </button>
          ) : null}
          {wallet.status === "missing" ? (
            <a href="https://starkey.app/" target="_blank" rel="noreferrer" className="block text-xs text-buy">
              Install StarKey
            </a>
          ) : null}
          <p className="text-2xs text-faint">
            Meme coins can go to zero. CATHEX never asks for a seed phrase or private key. The swap pays the connected
            wallet.
          </p>
        </div>
      )}
      {review ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-bg/80 p-4">
          <div className="w-full max-w-md rounded-lg border border-line bg-panel p-4">
            <h2 className="text-base font-semibold">
              {side === "buy" ? "Buy" : "Sell"} {token?.symbol}
            </h2>
            <p className="mt-2 text-sm text-muted">
              Dexlyn CPMM <span className="text-fg">scripts::swap</span>. StarKey must return a hash before this is
              treated as sent. A revert is not a fill.
            </p>
            <dl className="mt-3 space-y-1.5 text-xs">
              <Row label="You pay" value={`${amount} ${side === "buy" ? "SUPRA" : token?.symbol}`} />
              <Row label="Estimated out" value={outLabel ? `${outLabel} ${outSymbol}` : "—"} />
              <Row label="Minimum received" value={minLabel ? `${minLabel} ${outSymbol}` : "—"} />
              <Row label="Slippage" value={`${ui.slippage}%`} />
            </dl>
            {txHash ? (
              <a
                href={`${supraMainnet.explorer}/tx/${txHash}`}
                target="_blank"
                rel="noreferrer"
                className="num mt-3 block break-all text-xs text-cyan"
              >
                Sent {txHash}
              </a>
            ) : null}
            {txError ? <p className="mt-3 text-xs text-sell">{txError}</p> : null}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={closeReview} className="h-10 rounded-md border border-line">
                Close
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={submitting || Boolean(txHash) || !minOut}
                className={`h-10 rounded-md text-sm font-semibold text-bg disabled:opacity-40 ${side === "sell" ? "bg-sell" : "bg-buy"}`}
              >
                {submitting ? "Waiting for StarKey…" : txHash ? "Submitted" : "Confirm swap"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-faint">{label}</dt>
      <dd className="num min-w-0 break-words text-right text-fg">{value}</dd>
    </div>
  );
}
