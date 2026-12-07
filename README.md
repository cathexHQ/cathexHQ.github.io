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

This is an early scaffold, not a working app. See
[`src/modules/shell/ModuleStatus.ts`](src/modules/shell/ModuleStatus.ts)
for the honest, up-to-date status of every module — the dev home page
renders the same list. As of this commit:

- **Scaffolded (real code, with passing tests):** Core network config
  (`blockchain`), EIP-6963/EIP-1193 wallet discovery + connect flow —
  request accounts, ensure Core chain, MetaMask/OKX/Coinbase shortcuts
  plus any other EVM wallet (`wallet`), Core-only token validation
  (`token-discovery` — no live data source wired up yet, see its
  README), a couple of design-system primitives (`design-system`), the
  dev shell page (`shell`).
- **Not started:** auth, trading engine, DEX integrations, portfolio,
  social, squads, profiles, notifications, launchpad, database
  services, admin/monitoring. Each has a folder under `src/modules/`
  with a README describing its responsibility and the specific V1
  security findings it needs to fix, but no implementation yet.

Nothing here should be read as a working feature until its module
status says "Berfungsi" / "working" and has tests to back that up.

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
