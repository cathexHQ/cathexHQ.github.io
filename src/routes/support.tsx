import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/support")({
  component: Support,
});

const LINKS = [
  ["StarKey", "https://starkey.app/"],
  ["StarKey docs", "https://docs.starkey.app/"],
  ["Supra docs", "https://docs.supra.com/"],
  ["SupraScan", "https://suprascan.io"],
  ["Atmos", "https://atmos.ag/"],
];

function Support() {
  return (
    <Page title="Support" note="CATHEX trades existing Supra meme coins. It is not a token launchpad.">
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
        <li>Never type a seed phrase or private key into this site.</li>
        <li>Every swap must be approved inside StarKey. A green button here is not a filled trade.</li>
        <li>Meme coins can lose all value. Holder count is not a recommendation.</li>
        <li>Prices, candles, and pool reserves stay blank until a verified feed is connected.</li>
      </ul>
      <ul className="mt-4 space-y-2">
        {LINKS.map(([label, href]) => (
          <li key={href}>
            <a className="text-sm text-buy" href={href} target="_blank" rel="noreferrer">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
