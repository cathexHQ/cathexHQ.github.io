import { createFileRoute } from "@tanstack/react-router";
import { CatMark } from "@/components/token-mark";
import { VerifiedBadge } from "@/components/verified-badge";
import { useWallet } from "@/lib/wallet";
import { shortAddr } from "@/lib/supra/format";

export const Route = createFileRoute("/leaderboard")({
  component: Leaderboard,
});

function Leaderboard() {
  const wallet = useWallet();
  return (
    <div className="scroll h-full w-full overflow-y-auto px-4 pt-4 md:px-8 lg:px-10">
      <div className="flex items-end justify-between">
        <h1 className="text-lg font-semibold">CATHEX holders</h1>
        <span className="text-2xs text-faint">by balance, later</span>
      </div>
      <div className="mt-3 flex gap-2 text-xs">
        <span className="rounded-full bg-fg px-3 py-1 font-semibold text-ink">Holders</span>
        <span className="rounded-full px-3 py-1 text-faint">Profit off</span>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      <section className="rounded-3xl border border-line bg-panel p-4">
        <div className="flex items-center gap-2">
          <CatMark className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{wallet.address ? shortAddr(wallet.address) : "You"}</span>
              {wallet.address ? <VerifiedBadge address={wallet.address} /> : null}
            </p>
            <p className="text-2xs text-cyan">Rank —</p>
          </div>
          <div className="text-right">
            <p className="text-2xs text-faint">CATHEX</p>
            <p className="num text-sm text-sell">—</p>
          </div>
        </div>
      </section>
      <section className="rounded-3xl border border-dashed border-line px-4 py-10 text-center lg:py-16">
        <p className="text-sm font-semibold">Holder list is not live</p>
        <p className="mt-2 text-xs text-muted">
          This board is reserved for wallets that hold the CATHEX token. No contract is indexed yet, so ranks and
          balances are left blank instead of filled with sample traders.
        </p>
      </section>
      </div>
    </div>
  );
}
