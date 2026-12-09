# CATHEX V2

Independently rebuilt CATHEX frontend, targeting **Core Chain only**
(mainnet chain id 1116, dev on Core Testnet2 chain id 1114). This is a
clean, from-scratch codebase — CATHEX V1 (on Supra, this repo's `main`
branch) is used only as a design and feature reference, not as a code
base, and stays live in production untouched until V2 passes review.

Planning docs (not in this repo, to keep comments/review separate from
code):

- Security audit of V1: https://claude.ai/artifact/FLexZE72q6oARZSYKmfa5z
- V2 rebuild plan (decisions, architecture, roadmap): https://claude.ai/artifact/7rk1NHLtUeaLaPgP9Crt1S

## Status

This is a real, navigable multi-page app shell — not a finished
product, and NOT yet safe to trade real money on. Its layout and IA
are rebuilt to match CATHEX V1's real shell (same header, same 4-tab
nav — Callouts/Coins/Holders/Wallet — plus a 5th Launchpad tab V1
never had, same colors/typography/components), at the owner's
explicit request, so only the native token (Core, not Supra) and the
new Launchpad feature differ from V1. See
[`src/modules/shell/ModuleStatus.ts`](src/modules/shell/ModuleStatus.ts)
for the honest, up-to-date status of every module — the in-app "Status
Modul" page renders the same list. As of this commit:

- **Working (real code, with passing tests, backed by live data where
  applicable):** app shell navigation (`shell` — hash router across
  home/markets/trade/leaderboard/portfolio/launchpad/settings/support/
  status), Core network config + live native CORE balance via the
  connected wallet (`blockchain`), Wallet/Portfolio page (native
  balance only).
- **Scaffolded (real code, tested, but incomplete or demo-labeled):**
  wallet connect (`wallet`), Core-only token validation
  (`token-discovery` — no live listing source wired up, Coins page
  shows an honest empty state instead of invented tokens), verified
  ArcherSwap/IceCreamSwap contract addresses (`dex-integrations` — no
  swap logic yet), the Launchpad token-creation form (UI only, no
  contract, launch button locked pending audit), the Callouts feed on
  the home page (honest empty states, no demo content), the Wallet tab
  (real wallet address + balance, honest 0 followers/following, no
  backend beyond that), the header notification bell (honest empty
  state), design-system primitives.
- **Not started:** auth, trading engine (quote/routing logic), database
  services, admin/monitoring. Squads (a page that existed only in an
  earlier V2 draft, never in V1, and was never explicitly requested)
  was removed rather than kept as an orphaned demo page. Each real
  module has a folder under `src/modules/` with a README describing
  its responsibility and the specific V1 security findings it needs to
  fix.

Nothing here should be read as production-ready, and nothing should be
read as a working *trading/money* feature until its module status says
"Berfungsi" / "working" with real trades backing that claim — a page
existing is not the same as a page being safe to use with real funds.

## Running it

```sh
npm install
npm run dev        # local dev server
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run build      # production build (runs typecheck first)
```

## Stack

Vite + React 19 + TypeScript + Tailwind CSS, Vitest for tests. Chosen
to match the existing Vercel hosting without inventing new deployment
infrastructure; this can change if a later architecture review finds a
better fit.

## Ground rules (from the project directive — see planning docs above)

- Core Chain only. Never mix in tokens, prices, or transactions from
  any other network.
- Never invent a contract address, DEX router, or launch mechanism —
  verify against real, documented sources first.
- Never store seed phrases or private keys. CATHEX is not custodial.
- Never sign or submit a transaction without explicit wallet
  authorization.
- No production change, deploy, DNS change, or database change from
  this branch without the owner's explicit approval.
