import { createFileRoute, Link } from "@tanstack/react-router";
import { Page } from "@/components/page";
import { ProfileForm } from "@/components/profile-form";
import { useUi } from "@/lib/ui-state";
import { useWallet } from "@/lib/wallet";

export const Route = createFileRoute("/settings")({
  component: Settings,
});

const SLIPPAGES = [0.5, 1, 2, 3];

function Settings() {
  const ui = useUi();
  const wallet = useWallet();
  const lookKey = wallet.address?.toLowerCase() ?? "device";
  return (
    <Page title="Settings" wide note="Slippage sets the minimum received on a Dexlyn CPMM swap. Your name and bio are public once StarKey signs them.">
      <section>
        <h2 className="text-sm font-semibold">Profile</h2>
        <ProfileForm lookKey={lookKey} />
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-semibold">Slippage tolerance</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {SLIPPAGES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => ui.setSlippage(value)}
              className={`h-9 rounded-md px-3 text-sm ${ui.slippage === value ? "bg-buy text-bg" : "border border-line"}`}
            >
              {value}%
            </button>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-semibold">More</h2>
        <ul className="mt-2 space-y-2 text-sm">
          <li><Link to="/pools" className="text-buy">Liquidity and contract research</Link></li>
          <li><Link to="/bubble" className="text-buy">Bubble map</Link></li>
          <li><Link to="/leaderboard" className="text-buy">Leaderboard</Link></li>
          <li><Link to="/history" className="text-buy">History</Link></li>
          <li><Link to="/support" className="text-buy">Support and risks</Link></li>
        </ul>
      </section>
    </Page>
  );
}
