import { useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/cn";

type Card = "bio" | "profit";

export function ShareButton({
  name,
  supra,
  following,
  followers,
  avatar,
  bio,
  verified = false,
}: {
  name: string;
  supra: string | null;
  following: number;
  followers: string | null;
  avatar?: string | null;
  bio?: string | null;
  verified?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<Card>("bio");
  const [status, setStatus] = useState<string | null>(null);

  async function share() {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#120814";
    roundRect(ctx, 24, 24, 672, 912, 36);
    ctx.fill();
    ctx.fillStyle = "#1d1720";
    roundRect(ctx, 48, 180, 624, 620, 28);
    ctx.fill();
    try {
      const logo = await loadImage(avatar || "/cathex-logo.png");
      ctx.drawImage(logo, 280, 210, 160, 160);
    } catch {
      /* logo is optional */
    }
    ctx.fillStyle = "#fff6fb";
    ctx.font = "600 28px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name, 360, 410);
    if (verified) {
      const width = ctx.measureText(name).width;
      try {
        const badge = await loadImage("/gold-check.png");
        ctx.drawImage(badge, 360 + width / 2 + 8, 386, 28, 28);
      } catch {
        ctx.beginPath();
        ctx.fillStyle = "#e6b325";
        ctx.arc(360 + width / 2 + 22, 400, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (bio?.trim() && card === "bio") {
      ctx.font = "400 20px Inter, sans-serif";
      ctx.fillStyle = "#c9b3c0";
      drawLines(ctx, bio.trim(), 360, 448, 520, 26, 3);
    }
    ctx.font = "700 72px Inter, sans-serif";
    if (card === "bio") {
      ctx.fillStyle = "#fff6fb";
      ctx.fillText(supra ? trim(supra) : "—", 360, 520);
      ctx.font = "500 22px Inter, sans-serif";
      ctx.fillStyle = "#c9b3c0";
      ctx.fillText("SUPRA BALANCE", 360, 560);
      ctx.fillStyle = "#fff6fb";
      ctx.font = "600 28px Inter, sans-serif";
      ctx.fillText(String(following), 250, 640);
      ctx.fillText(followers ?? "—", 470, 640);
      ctx.font = "500 16px Inter, sans-serif";
      ctx.fillStyle = "#8d7484";
      ctx.fillText("FOLLOWING", 250, 670);
      ctx.fillText("FOLLOWERS", 470, 670);
    } else {
      ctx.fillStyle = "#ff5b6e";
      ctx.fillText("—", 360, 530);
      ctx.font = "500 22px Inter, sans-serif";
      ctx.fillStyle = "#c9b3c0";
      ctx.fillText("PROFIT IS NOT INDEXED", 360, 580);
      ctx.font = "500 18px Inter, sans-serif";
      ctx.fillText("Realized  —    Unrealized  —    Volume  —", 360, 660);
    }
    ctx.fillStyle = "#3eecff";
    ctx.font = "700 28px Inter, sans-serif";
    ctx.fillText("CATHEX", 360, 750);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], "cathex-card.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "CATHEX", text: `${name} on CATHEX` });
      setStatus("Shared");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cathex-card.png";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Saved the card. This browser cannot hand it to another app.");
  }

  return (
    <>
      <button
        type="button"
        aria-label="Share profile card"
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-full border border-line bg-panel text-fg"
      >
        <Upload className="size-4" />
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 px-4">
          <div className="w-full max-w-sm">
            <div className="rounded-3xl border border-line bg-[#160812] p-4 text-center">
              {avatar ? (
                <img src={avatar} alt="" className="mx-auto size-16 rounded-full object-cover" />
              ) : (
                <img src="/cathex-logo.png" alt="" className="mx-auto size-16" />
              )}
              <p className="mt-2 text-sm font-semibold">{name}</p>
              {bio?.trim() && card === "bio" ? <p className="mt-1 text-xs text-muted">{bio.trim()}</p> : null}
              {card === "bio" ? (
                <>
                  <p className="mt-3 text-3xl font-semibold">{supra ? trim(supra) : "—"}</p>
                  <p className="text-2xs uppercase tracking-wide text-faint">SUPRA balance</p>
                  <div className="mt-3 flex justify-center gap-8 text-sm">
                    <span>
                      <span className="block font-semibold">{following}</span>
                      <span className="text-2xs text-faint">Following</span>
                    </span>
                    <span>
                      <span className="block font-semibold">{followers ?? "—"}</span>
                      <span className="text-2xs text-faint">Followers</span>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-3 text-3xl font-semibold text-sell">—</p>
                  <p className="text-2xs uppercase tracking-wide text-faint">Profit not indexed</p>
                  <p className="mt-3 text-xs text-muted">Realized — · Unrealized — · Volume —</p>
                </>
              )}
              <p className="mt-4 text-sm font-semibold text-cyan">CATHEX</p>
            </div>
            <div className="mt-3 flex justify-center gap-6 text-sm">
              {(["bio", "profit"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCard(id)}
                  className={cn("capitalize", card === id ? "font-semibold text-fg" : "text-faint")}
                >
                  {id}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className="h-11 flex-1 rounded-full border border-line">
                Close
              </button>
              <button type="button" onClick={() => void share()} className="h-11 flex-1 rounded-full bg-buy font-semibold text-ink">
                Share
              </button>
            </div>
            {status ? <p className="mt-2 text-center text-2xs text-muted">{status}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

function trim(value: string) {
  return value.length > 12 ? `${value.slice(0, 12)}…` : value;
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("logo"));
    image.src = src;
  });
}
