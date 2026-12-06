# CATHEX V2 — branch checkpoint

This branch is the workspace for CATHEX V2: a new, independently-built
codebase targeting **Core Chain only** (mainnet chain id 1116, dev on
Core Testnet2 chain id 1114). It does not touch `main`, which keeps
serving CATHEX V1 (Supra) in production untouched.

Planning and decisions for this effort live in two documents (not in
this repo, to keep review and comments separate from code):

- Security audit of the existing V1 codebase (Fase 1):
  https://claude.ai/artifact/FLexZE72q6oARZSYKmfa5z
- V2 rebuild plan — confirmed decisions, module architecture, V1↔V2
  feature comparison, launchpad/audit workstream, roadmap:
  https://claude.ai/artifact/7rk1NHLtUeaLaPgP9Crt1S

Confirmed decisions driving this branch:

- V1 (Supra) stays live in production, unchanged, until V2 passes
  review and testing.
- V2 is built from scratch for Core Chain only; V1 is used purely as
  a design/feature reference, not as a code base.
- Trading routes through two Core-native DEXs: **ArcherSwap** and
  **IceCreamSwap**.
- Launchpad is a CATHEX-owned bonding-curve smart contract on Core,
  not a third-party integration — and requires an independent
  security audit before any mainnet deployment.

No production change, DNS change, database change, or deployment
happens from this branch without the owner's explicit approval.
