import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";
import { scanHref } from "@/lib/supra/format";
import { useWallet } from "@/lib/wallet";

export const Route = createFileRoute("/history")({
  component: History,
});

function History() {
  const wallet = useWallet();
  return (
    <Page
      title="Trading history"
      note="CATHEX only lists transactions it submitted and the chain confirmed. None have been sent from this session."
    >
      <p className="text-sm text-muted">No CATHEX trades yet.</p>
      {wallet.address ? (
        <a className="mt-3 inline-block text-sm text-buy" href={scanHref(wallet.address)} target="_blank" rel="noreferrer">
          View this wallet on SupraScan
        </a>
      ) : (
        <button type="button" onClick={() => void wallet.connect()} className="mt-3 text-sm text-buy">
          Connect to open your explorer history
        </button>
      )}
    </Page>
  );
}
