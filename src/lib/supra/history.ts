/** Historical SUPRA/USD. Empty when every source fails — never a drawn price. */

export type HistoryFrame = "1D" | "1W" | "1M" | "ALL";

export type HistoryPoint = { t: number; usd: number };

const FRAMES: HistoryFrame[] = ["1D", "1W", "1M", "ALL"];

export function isHistoryFrame(value: string): value is HistoryFrame {
  return (FRAMES as string[]).includes(value);
}

function sane(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 && n < 10 ? n : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

export function pointsFromLlama(body: unknown): HistoryPoint[] {
  const coins = asRecord(asRecord(body)?.coins);
  const row = asRecord(coins?.["coingecko:supra"]);
  const prices = Array.isArray(row?.prices) ? row.prices : [];
  const out: HistoryPoint[] = [];
  for (const item of prices) {
    const point = asRecord(item);
    const usd = sane(point?.price);
    const stamp = Number(point?.timestamp);
    if (!usd || !Number.isFinite(stamp)) continue;
    out.push({ t: stamp < 1e12 ? stamp * 1000 : stamp, usd });
  }
  return out;
}

export function pointsFromCoinGecko(body: unknown): HistoryPoint[] {
  const prices = asRecord(body)?.prices;
  if (!Array.isArray(prices)) return [];
  const out: HistoryPoint[] = [];
  for (const item of prices) {
    if (!Array.isArray(item)) continue;
    const usd = sane(item[1]);
    const stamp = Number(item[0]);
    if (!usd || !Number.isFinite(stamp)) continue;
    out.push({ t: stamp, usd });
  }
  return out;
}

export function pointsFromPaprika(body: unknown): HistoryPoint[] {
  if (!Array.isArray(body)) return [];
  const out: HistoryPoint[] = [];
  for (const item of body) {
    const point = asRecord(item);
    const usd = sane(point?.price);
    const stamp = typeof point?.timestamp === "string" ? Date.parse(point.timestamp) : NaN;
    if (!usd || !Number.isFinite(stamp)) continue;
    out.push({ t: stamp, usd });
  }
  return out;
}

export function tidyPoints(points: HistoryPoint[], max = 200) {
  const sorted = points
    .filter((point) => Number.isFinite(point.t) && point.usd > 0 && point.usd < 10)
    .sort((a, b) => a.t - b.t);
  const unique: HistoryPoint[] = [];
  for (const point of sorted) {
    const prev = unique[unique.length - 1];
    if (prev && prev.t === point.t) unique[unique.length - 1] = point;
    else unique.push(point);
  }
  if (unique.length <= max) return unique;
  const out: HistoryPoint[] = [];
  const step = (unique.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(unique[Math.round(i * step)]!);
  return out;
}

/** Scale a fixed SUPRA portfolio by each historical price, then pin the live quote. */
export function markPortfolio(totalSupra: number, points: HistoryPoint[], live: number | null, now = Date.now()) {
  if (!(totalSupra > 0) || points.length < 2) return [];
  const series = points.map((point) => ({ t: point.t, usd: totalSupra * point.usd }));
  if (live != null && live > 0 && live < 10) series.push({ t: now, usd: totalSupra * live });
  return series;
}

export function moveOf(series: Array<{ usd: number }>) {
  if (series.length < 2) return null;
  const start = series[0]?.usd;
  const end = series[series.length - 1]?.usd;
  if (start == null || end == null || !(start > 0) || !Number.isFinite(end)) return null;
  return { usd: end - start, pct: ((end - start) / start) * 100 };
}

async function readJson(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) return null;
  return response.json();
}

function paprikaStart(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 19) + "Z";
}

const loaders: Record<HistoryFrame, Array<() => Promise<HistoryPoint[]>>> = {
  "1D": [
    async () => pointsFromLlama(await readJson("https://coins.llama.fi/chart/coingecko:supra?period=15m&span=96")),
    async () => pointsFromCoinGecko(await readJson("https://api.coingecko.com/api/v3/coins/supra/market_chart?vs_currency=usd&days=1")),
    async () =>
      pointsFromPaprika(
        await readJson(`https://api.coinpaprika.com/v1/tickers/supra-supra/historical?start=${paprikaStart(1)}&interval=1h`),
      ),
  ],
  "1W": [
    async () => pointsFromLlama(await readJson("https://coins.llama.fi/chart/coingecko:supra?period=4h&span=42")),
    async () => pointsFromCoinGecko(await readJson("https://api.coingecko.com/api/v3/coins/supra/market_chart?vs_currency=usd&days=7")),
    async () =>
      pointsFromPaprika(
        await readJson(`https://api.coinpaprika.com/v1/tickers/supra-supra/historical?start=${paprikaStart(7)}&interval=6h`),
      ),
  ],
  "1M": [
    async () => pointsFromLlama(await readJson("https://coins.llama.fi/chart/coingecko:supra?period=1d&span=30")),
    async () =>
      pointsFromPaprika(
        await readJson(`https://api.coinpaprika.com/v1/tickers/supra-supra/historical?start=${paprikaStart(31)}&interval=1d`),
      ),
    async () => pointsFromCoinGecko(await readJson("https://api.coingecko.com/api/v3/coins/supra/market_chart?vs_currency=usd&days=30")),
  ],
  ALL: [
    async () => pointsFromLlama(await readJson("https://coins.llama.fi/chart/coingecko:supra?period=1d&span=400")),
    async () =>
      pointsFromPaprika(
        await readJson(`https://api.coinpaprika.com/v1/tickers/supra-supra/historical?start=${paprikaStart(365)}&interval=1d`),
      ),
  ],
};

const cache = new Map<HistoryFrame, { at: number; points: HistoryPoint[] }>();

export async function readSupraHistory(frame: HistoryFrame) {
  const hit = cache.get(frame);
  if (hit && Date.now() - hit.at < 60_000 && hit.points.length >= 2) return hit.points;
  for (const load of loaders[frame]) {
    try {
      const points = tidyPoints(await load());
      if (points.length >= 2) {
        cache.set(frame, { at: Date.now(), points });
        return points;
      }
    } catch {
      /* try the next history source */
    }
  }
  return hit?.points ?? [];
}
