import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { Page } from "@/components/page";
import { supraMainnet } from "@/lib/supra/contracts";
import { scanHref, shortAddr } from "@/lib/supra/format";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/pools")({
  component: Pools,
});

function Pools() {
  const boot = root.useLoaderData();
  const research = boot.research;
  return (
    <Page
      title="Liquidity"
      note="CATHEX reads existing venues. It does not create pools, deploy coins, or draw a bonding curve."
    >
      <section className="rounded-md border border-line p-3">
        <h2 className="text-sm font-semibold">Supplied account</h2>
        <p className="num mt-1 break-all text-xs text-muted">{research.address}</p>
        <p className="mt-2 text-sm">{research.verdict}</p>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-faint">Sequence</dt>
            <dd className="num">{research.sequence ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">Published modules</dt>
            <dd className="num">{research.moduleCount ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">Chain</dt>
            <dd className="num">{boot.chainId ?? "—"}</dd>
          </div>
        </dl>
        {research.error ? <p className="mt-2 text-xs text-sell">{research.error}</p> : null}
        <ul className="mt-3 space-y-1">
          {research.resourceTypes.map((type) => (
            <li key={type} className="num break-all text-2xs text-muted">
              {type}
            </li>
          ))}
        </ul>
        <a className="mt-3 inline-block text-xs text-buy" href={scanHref(research.address)} target="_blank" rel="noreferrer">
          Open {shortAddr(research.address)} on SupraScan
        </a>
      </section>
      <section className="mt-4 grid gap-3 md:grid-cols-2">
        {supraMainnet.integrations.map((item) => (
          <article key={item.id} className="rounded-md border border-line p-3">
            <h2 className="text-sm font-semibold">{item.name}</h2>
            <p className="mt-1 text-xs uppercase tracking-wide text-buy">{item.status.replaceAll("-", " ")}</p>
            <p className="mt-2 text-sm text-muted">{item.note}</p>
            <a className="mt-2 inline-block text-xs text-buy" href={item.docs} target="_blank" rel="noreferrer">
              Docs
            </a>
          </article>
        ))}
      </section>
      <p className="mt-4 text-sm text-muted">No pool rows. Reserves are not invented when the index refuses the request.</p>
    </Page>
  );
}
