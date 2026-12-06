import { Link, useRouterState } from "@tanstack/react-router";
import { MessagesSquare, Trophy, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { NotifyBell } from "@/components/notify-bell";
import { cn } from "@/lib/cn";
import { shortAddr } from "@/lib/supra/format";
import type { Bootstrap } from "@/lib/supra/types";
import { useWallet } from "@/lib/wallet";

const TABS = [
  { to: "/", label: "Callouts", icon: MessagesSquare },
  { to: "/markets", label: "Coins", icon: CoinsIcon },
  { to: "/leaderboard", label: "Holders", icon: Trophy },
  { to: "/portfolio", label: "Wallet", icon: Wallet },
] as const;

function CoinsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden>
      <circle cx="9.1" cy="13.4" r="5.15" />
      <circle cx="14.9" cy="10.2" r="5.15" />
    </svg>
  );
}

function tabActive(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || (to === "/markets" && path === "/trade");
}

export function Shell({ boot, children }: { boot: Bootstrap; children: ReactNode }) {
  const wallet = useWallet();
  const path = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-bg text-fg">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 md:px-5">
        <Link to="/" search={{ compose: "", post: "" }} className="shrink-0 text-lg font-semibold tracking-tight">
          CATHEX
        </Link>
        <span className="shrink-0 text-xs text-muted">Supra mainnet</span>
        <nav className="ml-2 hidden items-center gap-1 md:flex">
          {TABS.map((tab) => {
            const active = tabActive(path, tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                search={tab.to === "/" ? { compose: "", post: "" } : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm text-muted",
                  active && "bg-panel font-semibold text-fg",
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-muted sm:inline">{wallet.address ? shortAddr(wallet.address) : "No wallet"}</span>
          <button
            type="button"
            onClick={() => void wallet.connect()}
            className="h-8 rounded-md bg-fg px-3 text-xs font-semibold text-ink"
          >
            {wallet.address ? "Connected" : "Connect"}
          </button>
          <NotifyBell />
        </div>
      </header>
      {wallet.status === "missing" ? (
        <button
          type="button"
          onClick={() => window.open(window.location.href, "_blank", "noopener")}
          className="mx-3 mt-2 rounded-md border border-line px-3 py-1.5 text-left text-xs text-muted"
        >
          {wallet.error ?? "StarKey was not found."} Open this page in a browser tab to connect.
        </button>
      ) : null}
      {!wallet.chainOk ? (
        <button
          type="button"
          onClick={() => void wallet.switchMainnet()}
          className="mx-3 mt-2 rounded-md border border-line px-3 py-1.5 text-left text-xs text-muted"
        >
          StarKey is not on chain {boot.chainId ?? 8}. Tap to switch. Trades stay off.
        </button>
      ) : null}
      <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      <nav className="flex items-center justify-around border-t border-line px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tabActive(path, tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              search={tab.to === "/" ? { compose: "", post: "" } : undefined}
              className={cn("flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-2xs text-faint", active && "text-buy")}
            >
              <Icon className="size-5" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
