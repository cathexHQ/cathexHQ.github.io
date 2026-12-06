import { useEffect, useState } from "react";
import { getSupraHistory, getSupraUsd, getTokenMarketCap } from "@/lib/supra/bootstrap";
import type { HistoryFrame, HistoryPoint } from "@/lib/supra/history";

let current: number | null = null;
let timer: number | null = null;
const listeners = new Set<(usd: number | null) => void>();

async function pull() {
  try {
    const next = await getSupraUsd();
    if (typeof next.usd === "number" && next.usd > 0) {
      current = next.usd;
      for (const listener of listeners) listener(current);
    }
  } catch {
    /* keep the last good market price */
  }
}

/** Shared SUPRA/USD quote. Refreshes once a minute for every card that shows it. */
export function useSupraUsd() {
  const [usd, setUsd] = useState<number | null>(current);
  useEffect(() => {
    listeners.add(setUsd);
    if (current != null) setUsd(current);
    if (listeners.size === 1) {
      void pull();
      timer = window.setInterval(() => void pull(), 60_000);
    }
    return () => {
      listeners.delete(setUsd);
      if (listeners.size === 0 && timer != null) {
        window.clearInterval(timer);
        timer = null;
      }
    };
  }, []);
  return usd;
}

const historyCache = new Map<HistoryFrame, HistoryPoint[]>();

/** Shared SUPRA/USD history for the portfolio chart. One request per range. */
export function useSupraHistory(frame: HistoryFrame) {
  const [points, setPoints] = useState<HistoryPoint[]>(() => historyCache.get(frame) ?? []);
  useEffect(() => {
    let cancel = false;
    const cached = historyCache.get(frame);
    if (cached) setPoints(cached);
    async function pull() {
      try {
        const next = await getSupraHistory({ data: { frame } });
        if (!Array.isArray(next.points) || next.points.length < 2) return;
        historyCache.set(frame, next.points);
        if (!cancel) setPoints(next.points);
      } catch {
        /* keep the last real series */
      }
    }
    void pull();
    const timer = window.setInterval(() => void pull(), 60_000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, [frame]);
  return points;
}

const mcCache = new Map<string, number | null>();
const mcPending = new Map<string, Promise<number | null>>();

/** Real USD market cap for one listed coin. Missing supply or spot stays null. */
export function useMarketCap(tokenId: string | null | undefined) {
  const [usd, setUsd] = useState<number | null>(tokenId ? (mcCache.get(tokenId) ?? null) : null);
  useEffect(() => {
    if (!tokenId) return;
    if (mcCache.has(tokenId)) {
      setUsd(mcCache.get(tokenId) ?? null);
      return;
    }
    let cancel = false;
    const job =
      mcPending.get(tokenId) ??
      getTokenMarketCap({ data: { tokenId } })
        .then((row) => row.usd)
        .catch(() => null);
    mcPending.set(tokenId, job);
    void job.then((value) => {
      mcCache.set(tokenId, value);
      mcPending.delete(tokenId);
      if (!cancel) setUsd(value);
    });
    return () => {
      cancel = true;
    };
  }, [tokenId]);
  return usd;
}
