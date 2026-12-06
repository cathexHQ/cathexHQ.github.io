import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { TokenMark } from "@/components/token-mark";
import { getDexlynChart } from "@/lib/supra/bootstrap";
import { isNativeCoin } from "@/lib/supra/contracts";
import { fullNum, knownHolders, scanAddress, scanHref, shortId, symbolCounts, trimAmount } from "@/lib/supra/format";
import type { Bootstrap, Candle, ListedToken } from "@/lib/supra/types";
import { cn } from "@/lib/cn";

const FRAMES = ["4H", "1D", "1W"] as const;

export function ChartPanel({ boot, token }: { boot: Bootstrap; token: ListedToken | null }) {
  const [copied, setCopied] = useState(false);
  const [frame, setFrame] = useState<(typeof FRAMES)[number]>("1D");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [chartError, setChartError] = useState<string | null>(null);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const shared = token ? (symbolCounts(boot.tokens).get(token.symbol) ?? 0) > 1 : false;
  const holders = token ? knownHolders(token) : null;
  const last = candles.at(-1);
  const price = last ? trimAmount(String(last.close)) : token?.spotSupra ? trimAmount(token.spotSupra) : null;
  const change = last && last.open ? ((last.close - last.open) / last.open) * 100 : null;

  async function copyAddress() {
    if (!token) return;
    await navigator.clipboard.writeText(token.tokenId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  useEffect(() => {
    const native = token ? token.kind === "native" || isNativeCoin(token.coinType) : false;
    if (!token?.faMetadata || native) {
      setCandles([]);
      setChartError(
        !token
          ? null
          : native
            ? "SUPRA is the quote coin, so there is no SUPRA pair chart."
            : "No Dexlyn asset address for a chart.",
      );
      return;
    }
    let dead = false;
    setCandles([]);
    setChartError(null);
    void getDexlynChart({ data: { fa: token.faMetadata, frame } })
      .then((result) => {
        if (dead) return;
        setCandles(result.candles);
        setChartError(result.error);
      })
      .catch((error: unknown) => {
        if (dead) return;
        setCandles([]);
        setChartError(error instanceof Error ? error.message : "Dexlyn chart failed.");
      });
    return () => {
      dead = true;
    };
  }, [token?.faMetadata, token?.coinType, token?.kind, frame]);

  useEffect(() => {
    if (!node || !candles.length) return;
    let dead = false;
    let cleanup = () => {};
    void import("lightweight-charts").then((lc) => {
      if (dead) return;
      const style = getComputedStyle(document.documentElement);
      const chart = lc.createChart(node, {
        width: node.clientWidth,
        height: node.clientHeight,
        layout: {
          background: { type: lc.ColorType.Solid, color: "#0c0a10" },
          textColor: style.getPropertyValue("--color-muted").trim() || "#c9b3c0",
          fontFamily: "Inter, sans-serif",
          fontSize: 11,
        },
        grid: {
          vertLines: { color: "#2a2230" },
          horzLines: { color: "#2a2230" },
        },
        rightPriceScale: { borderColor: "#3a2c38" },
        timeScale: { borderColor: "#3a2c38" },
      });
      const series = chart.addCandlestickSeries({
        upColor: style.getPropertyValue("--color-cyan").trim() || "#3eecff",
        downColor: style.getPropertyValue("--color-sell").trim() || "#ff5b6e",
        borderVisible: false,
        wickUpColor: style.getPropertyValue("--color-cyan").trim() || "#3eecff",
        wickDownColor: style.getPropertyValue("--color-sell").trim() || "#ff5b6e",
      });
      series.setData(candles.map((candle) => ({ ...candle, time: candle.time as never })));
      chart.timeScale().fitContent();
      const observer = new ResizeObserver(() => {
        chart.applyOptions({ width: node.clientWidth, height: node.clientHeight });
      });
      observer.observe(node);
      cleanup = () => {
        observer.disconnect();
        chart.remove();
      };
    });
    return () => {
      dead = true;
      cleanup();
    };
  }, [node, candles]);

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 px-3 py-2">
        {token ? (
          <>
            <TokenMark symbol={token.symbol} verified={token.listing === "verified"} logoUrl={token.logoUrl} className="size-10" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold">{token.symbol}</h1>
                {token.listing === "verified" ? <span className="text-2xs text-cyan">Verified</span> : null}
                {shared ? <span className="text-2xs text-faint">shared</span> : null}
              </div>
              <p className="truncate text-2xs text-muted">{token.name}</p>
            </div>
            <div className="text-right">
              <p className="num text-sm font-semibold text-cyan">{price ?? "—"}</p>
              <p className="text-2xs text-faint">
                {price ? "SUPRA" : "no price"}
                {change != null ? (
                  <span className={change >= 0 ? "text-cyan" : "text-sell"}>
                    {" "}
                    {change >= 0 ? "+" : ""}
                    {change.toFixed(2)}%
                  </span>
                ) : null}
              </p>
            </div>
          </>
        ) : (
          <h1 className="text-base font-semibold">Pick a coin</h1>
        )}
      </div>
      <div className="flex gap-1 px-3">
        {FRAMES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFrame(item)}
            className={cn("h-7 rounded-full px-2 text-2xs", frame === item ? "bg-fg text-ink" : "text-muted")}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="relative mx-3 mt-2 h-52 overflow-hidden rounded-3xl border border-line bg-[#0c0a10] sm:h-80 lg:mx-6 lg:h-[min(40rem,calc(100dvh-15rem))]">
        <div ref={setNode} className="absolute inset-0" />
        {!candles.length ? (
          <p className="absolute bottom-3 left-3 max-w-[16rem] text-2xs text-faint">
            {chartError ?? "Loading Dexlyn candles…"}
          </p>
        ) : null}
      </div>
      {token ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-2xs text-muted">
          <span>{holders != null ? `${fullNum(holders)} holders` : "— holders"}</span>
          <button type="button" onClick={() => void copyAddress()} className="inline-flex items-center gap-1">
            <Copy className="size-3" />
            {copied ? "Copied" : shortId(token.tokenId)}
          </button>
          <a href={scanHref(scanAddress(token))} target="_blank" rel="noreferrer" className="text-cyan">
            SupraScan
          </a>
        </div>
      ) : null}
    </div>
  );
}
