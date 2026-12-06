import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, X } from "lucide-react";
import { Face, age } from "@/components/face";
import { TokenMark } from "@/components/token-mark";
import { cn } from "@/lib/cn";
import { fitImageFile } from "@/lib/fit-image";
import type { PublicCallout } from "@/lib/social/api";
import { getDexlynChart } from "@/lib/supra/bootstrap";
import { DisplayName } from "@/components/verified-badge";
import { isGoldVerified } from "@/lib/social/verified";
import { compactUsd, formatUsd, shortAddr, supraToUsd } from "@/lib/supra/format";
import { useSupraUsd } from "@/lib/supra/price";
import type { Candle, ListedToken } from "@/lib/supra/types";

type Mode = "callout" | "profit" | "multiple";
type Preset = "night" | "pink" | "cyan";

const PRESETS: Array<{ id: Preset; className: string }> = [
  { id: "night", className: "bg-bg" },
  { id: "pink", className: "bg-[radial-gradient(circle_at_top,var(--color-buy),var(--color-bg)_70%)]" },
  { id: "cyan", className: "bg-[radial-gradient(circle_at_top,var(--color-cyan),var(--color-bg)_70%)]" },
];

export function CalloutShare({
  post,
  token,
  mcUsd,
  open,
  onClose,
}: {
  post: PublicCallout | null;
  token: ListedToken | null;
  mcUsd: number | null;
  open: boolean;
  onClose: () => void;
}) {
  const price = useSupraUsd();
  const [mode, setMode] = useState<Mode>("callout");
  const [preset, setPreset] = useState<Preset>("night");
  const [upload, setUpload] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode("callout");
    setStatus(null);
    setNotice(null);
  }, [open, post?.id]);

  useEffect(() => {
    if (!open || !token?.faMetadata) {
      setCandles([]);
      return;
    }
    let cancel = false;
    void getDexlynChart({ data: { fa: token.faMetadata, frame: "1D" } })
      .then((result) => {
        if (!cancel) setCandles(result.candles);
      })
      .catch(() => {
        if (!cancel) setCandles([]);
      });
    return () => {
      cancel = true;
    };
  }, [open, token?.faMetadata]);

  if (!open) return null;

  const position = supraToUsd(post?.positionSupra, price);
  const mc = mcUsd != null ? compactUsd(mcUsd) : "—";

  async function onBackground(file: File | undefined) {
    if (!file) return;
    try {
      setUpload(await fitImageFile(file, 1080, 1350, 0.72));
      setNotice(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not use that image.");
    }
  }

  async function share() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    await paintCard(ctx, {
      preset,
      upload,
      mode,
      name: post?.name || (post ? shortAddr(post.author) : "CATHEX"),
      verified: isGoldVerified(post?.author),
      text: post?.text ?? "No callout to share yet.",
      when: post ? age(post.createdAt) : "",
      symbol: post?.symbol ?? token?.symbol ?? "",
      tokenName: post?.tokenName ?? token?.name ?? "",
      logo: post?.logoUrl ?? token?.logoUrl ?? null,
      avatar: post?.avatar ?? null,
      mc,
      position: position == null ? "—" : formatUsd(position),
      candles,
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], "cathex-callout.png", { type: "image/png" });
    const title = post?.symbol ? `${post.symbol} on CATHEX` : "CATHEX callout";
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title, text: post?.text ?? title });
        setStatus("Shared");
        return;
      } catch {
        /* the user dismissed the sheet */
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cathex-callout.png";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Saved the card. This browser cannot hand it to another app.");
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-black/80">
      <div className="flex items-center justify-between px-4 pt-4">
        <button type="button" aria-label="Close" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-panel text-fg">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        <div className={cn("relative aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl", !upload && PRESETS.find((item) => item.id === preset)?.className)}>
          {upload ? <img src={upload} alt="" className="absolute inset-0 size-full object-cover" /> : null}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/10 to-black/75" />
          <div className="relative flex h-full flex-col p-4">
            <div className="flex items-center gap-2">
              <TokenMark symbol={post?.symbol ?? token?.symbol ?? "•"} logoUrl={post?.logoUrl ?? token?.logoUrl} className="size-11" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{post?.tokenName || token?.name || "CATHEX"}</span>
                <span className="block truncate text-xs text-muted">{post?.symbol || token?.symbol || ""}</span>
              </span>
              <span className="num ml-auto shrink-0 text-lg font-bold">{mc}</span>
            </div>
            <Spark points={candles.map((candle) => candle.close)} />
            <div className="mt-auto">
              {mode === "profit" ? (
                <div className="mb-3 flex justify-end gap-8 text-right">
                  <span>
                    <span className="block text-xs text-faint">Position</span>
                    <span className="num text-lg font-semibold">{position == null ? "—" : formatUsd(position)}</span>
                  </span>
                  <span>
                    <span className="block text-xs text-faint">Profit</span>
                    <span className="num text-lg font-semibold text-faint" title="A purchase price is not stored.">—</span>
                  </span>
                </div>
              ) : null}
              {mode === "multiple" ? (
                <p className="mb-3 text-right">
                  <span className="block text-xs text-faint">Multiple</span>
                  <span className="num text-lg font-semibold text-faint" title="Needs a purchase price.">—</span>
                </p>
              ) : null}
              {post ? (
                <div className="flex items-center gap-2">
                  <Face avatar={post.avatar} address={post.author} className="size-8" />
                  <DisplayName name={post.name} address={post.author} className="text-sm font-semibold" />
                  <span className="shrink-0 text-xs text-faint">{age(post.createdAt)}</span>
                </div>
              ) : null}
              <p className="mt-2 line-clamp-4 text-sm leading-snug whitespace-pre-wrap">{post?.text ?? "No callout to share yet."}</p>
              <p className="mt-3 text-xs font-semibold text-cyan">CATHEX</p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-8 pb-3 text-sm">
        {(
          [
            ["callout", "Callout"],
            ["profit", "Profit"],
            ["multiple", "Multiple"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setMode(id)} className={mode === id ? "font-semibold text-fg" : "text-faint"}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={`${item.id} background`}
              onClick={() => {
                setPreset(item.id);
                setUpload(null);
              }}
              className={cn("size-8 rounded-full border", item.className, (preset === item.id && !upload) ? "border-fg" : "border-line")}
            />
          ))}
          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-panel px-3 text-sm">
            {upload ? <img src={upload} alt="" className="size-6 rounded-full object-cover" /> : <ImagePlus className="size-4" />}
            Background
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void onBackground(file);
              }}
            />
          </label>
        </div>
        <button type="button" onClick={() => void share()} className="ml-auto h-11 shrink-0 rounded-full bg-buy px-5 text-sm font-semibold text-ink">
          Share
        </button>
      </div>
      {status || notice ? <p className="px-4 pb-3 text-center text-2xs text-muted">{notice ?? status}</p> : null}
    </div>,
    document.body,
  );
}

function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <div className="flex-1" />;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const d = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 100;
      const y = 100 - ((point - min) / span) * 100;
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-4 h-24 w-full text-cyan">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

async function paintCard(
  ctx: CanvasRenderingContext2D,
  input: {
    preset: Preset;
    upload: string | null;
    mode: Mode;
    name: string;
    verified: boolean;
    text: string;
    when: string;
    symbol: string;
    tokenName: string;
    logo: string | null;
    avatar: string | null;
    mc: string;
    position: string;
    candles: Candle[];
  },
) {
  const { width, height } = ctx.canvas;
  if (input.upload) {
    try {
      const photo = await loadImage(input.upload);
      const scale = Math.max(width / photo.width, height / photo.height);
      const dw = photo.width * scale;
      const dh = photo.height * scale;
      ctx.drawImage(photo, (width - dw) / 2, (height - dh) / 2, dw, dh);
    } catch {
      fillPreset(ctx, input.preset, width, height);
    }
  } else {
    fillPreset(ctx, input.preset, width, height);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "rgba(0,0,0,0.15)");
  shade.addColorStop(0.55, "rgba(0,0,0,0.05)");
  shade.addColorStop(1, "rgba(0,0,0,0.72)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#fff6fb";
  ctx.textAlign = "left";
  ctx.font = "700 42px Inter, sans-serif";
  ctx.fillText(input.tokenName || input.symbol || "CATHEX", 150, 120);
  ctx.fillStyle = "#c9b3c0";
  ctx.font = "400 28px Inter, sans-serif";
  ctx.fillText(input.symbol, 150, 162);
  ctx.textAlign = "right";
  ctx.fillStyle = "#fff6fb";
  ctx.font = "700 48px Inter, sans-serif";
  ctx.fillText(input.mc, width - 64, 130);
  try {
    const logo = await loadImage(input.logo || "/cathex-logo.png");
    roundImage(ctx, logo, 56, 72, 80);
  } catch {
    /* logo is optional */
  }

  const closes = input.candles.map((candle) => candle.close);
  if (closes.length > 1) {
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const span = max - min || 1;
    ctx.beginPath();
    ctx.strokeStyle = "#3eecff";
    ctx.lineWidth = 6;
    closes.forEach((point, index) => {
      const x = 64 + (index / (closes.length - 1)) * (width - 128);
      const y = 280 + (1 - (point - min) / span) * 280;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  let y = height - 360;
  if (input.mode === "profit") {
    ctx.textAlign = "right";
    ctx.fillStyle = "#8d7484";
    ctx.font = "500 24px Inter, sans-serif";
    ctx.fillText("Profit", width - 64, y);
    ctx.fillText("Position", width - 280, y);
    ctx.fillStyle = "#8d7484";
    ctx.font = "700 42px Inter, sans-serif";
    ctx.fillText("—", width - 64, y + 52);
    ctx.fillStyle = "#fff6fb";
    ctx.fillText(input.position, width - 280, y + 52);
    y += 110;
  }
  if (input.mode === "multiple") {
    ctx.textAlign = "right";
    ctx.fillStyle = "#8d7484";
    ctx.font = "500 24px Inter, sans-serif";
    ctx.fillText("Multiple", width - 64, y);
    ctx.font = "700 42px Inter, sans-serif";
    ctx.fillText("—", width - 64, y + 52);
    y += 110;
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff6fb";
  ctx.font = "700 32px Inter, sans-serif";
  const nameWidth = ctx.measureText(input.name).width;
  ctx.fillText(input.name, 140, y);
  let afterName = 140 + nameWidth;
  if (input.verified) {
    try {
      const badge = await loadImage("/gold-check.png");
      ctx.drawImage(badge, afterName + 8, y - 28, 32, 32);
    } catch {
      ctx.beginPath();
      ctx.fillStyle = "#e6b325";
      ctx.arc(afterName + 22, y - 10, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    afterName += 44;
  }
  ctx.fillStyle = "#8d7484";
  ctx.font = "400 26px Inter, sans-serif";
  ctx.fillText(input.when, afterName + 16, y);
  try {
    if (input.avatar) {
      const face = await loadImage(input.avatar);
      roundImage(ctx, face, 56, y - 36, 64);
    }
  } catch {
    /* avatar is optional */
  }
  ctx.fillStyle = "#fff6fb";
  ctx.font = "400 32px Inter, sans-serif";
  drawLines(ctx, input.text, 56, y + 56, width - 120, 42, 4);
  ctx.fillStyle = "#3eecff";
  ctx.font = "700 28px Inter, sans-serif";
  ctx.fillText("CATHEX", 56, height - 64);
}

function fillPreset(ctx: CanvasRenderingContext2D, preset: Preset, width: number, height: number) {
  const gradient = ctx.createRadialGradient(width * 0.35, 80, 40, width * 0.5, height * 0.4, height);
  if (preset === "pink") gradient.addColorStop(0, "#ff4fa3");
  else if (preset === "cyan") gradient.addColorStop(0, "#3eecff");
  else gradient.addColorStop(0, "#141016");
  gradient.addColorStop(0.7, "#07060b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function roundImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, size: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, x, y, size, size);
  ctx.restore();
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((row, index) => {
    const shown = index === maxLines - 1 && lines.length > maxLines ? `${row.slice(0, 42)}…` : row;
    ctx.fillText(shown, x, y + index * lineHeight);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}
