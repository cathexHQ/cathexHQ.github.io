import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { Face } from "@/components/face";
import { DisplayName } from "@/components/verified-badge";
import { searchTraders, type TraderHit } from "@/lib/social/api";
import { shortAddr } from "@/lib/supra/format";

export function TraderSearch({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<TraderHit[]>([]);
  const [phase, setPhase] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setRows([]);
      setPhase("idle");
      setError(null);
      return;
    }
    let cancel = false;
    setPhase("loading");
    const timer = window.setTimeout(() => {
      void searchTraders({ data: { query: trimmed } })
        .then((next) => {
          if (cancel) return;
          setRows(next);
          setPhase("ready");
          setError(null);
        })
        .catch((err) => {
          if (cancel) return;
          setRows([]);
          setPhase("error");
          setError(err instanceof Error ? err.message : "Search failed.");
        });
    }, 220);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function open(address: string) {
    onClose();
    void navigate({ to: "/u/$address", params: { address } });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Search traders"
        className="flex h-[min(36rem,92dvh)] w-full flex-col rounded-t-3xl bg-bg sm:max-w-md sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-2 border-b border-line px-3 py-3">
          <form
            className="flex min-w-0 flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery((value) => value.trim());
            }}
          >
            <Search className="size-4 shrink-0 text-cyan" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name or wallet address"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="grid size-8 place-items-center text-faint">
                <X className="size-4" />
              </button>
            ) : null}
            <button type="submit" className="h-9 shrink-0 rounded-full bg-fg px-3 text-xs font-semibold text-ink">
              Search
            </button>
          </form>
          <button type="button" aria-label="Close search" onClick={onClose} className="grid size-9 shrink-0 place-items-center text-faint">
            <X className="size-4" />
          </button>
        </header>
        <div className="scroll min-h-0 flex-1 overflow-y-auto px-3">
          {phase === "idle" ? (
            <p className="px-1 py-6 text-sm text-muted">Search a username or paste a wallet address. Only people who joined CATHEX appear.</p>
          ) : null}
          {phase === "loading" ? <p className="px-1 py-6 text-sm text-muted">Searching…</p> : null}
          {phase === "error" ? <p className="px-1 py-6 text-sm text-sell">{error}</p> : null}
          {phase === "ready" && !rows.length ? (
            <p className="px-1 py-6 text-sm text-muted">No CATHEX traders match.</p>
          ) : null}
          {phase === "ready" ? (
            <ul>
              {rows.map((row) => (
                <li key={row.address} className="border-b border-line">
                  <button type="button" onClick={() => open(row.address)} className="flex w-full items-center gap-3 py-3 text-left">
                    <Face avatar={row.avatar} address={row.address} />
                    <span className="min-w-0 flex-1">
                      <DisplayName name={row.name} address={row.address} className="text-sm font-semibold" />
                      <span className="mt-0.5 block truncate text-2xs text-muted">
                        {row.name.trim() ? `${shortAddr(row.address)} · ` : ""}
                        {row.followers} followers · {row.callouts} callouts
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
