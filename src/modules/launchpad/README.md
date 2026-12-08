# launchpad

**Status: scaffolded — form UI only, no contract.**

CATHEX's own bonding-curve token launch mechanism on Core Chain. Separate workstream from the rest of the app — see the V2 rebuild plan's launchpad/audit section. No contract address, bonding-curve parameter, or launch claim may be invented here. MUST NOT be deployed to mainnet without an independent third-party security audit.

## What's real right now

`src/modules/shell/pages/LaunchpadPage.tsx` — a full token-creation form
(identity, tax/bonding-curve mechanics with presets, launch settings,
live preview), built as pure UI state with no blockchain calls. Its
field/flow structure (identity → trading mechanics & tax → launch
settings → live preview → review) follows the general pattern used by
existing Core-chain bonding-curve launchpads — reviewed 2026-12-07 at
the owner's request against https://www.memeko.fun/create/ for
reference, but with CATHEX's own copy, branding, and allocation-preset
numbers; nothing from that or any other site's design is reproduced.

The "launch" action is permanently disabled in the UI with an
explanation, and the form builds no transaction.

## What's still missing

- CATHEX's own bonding-curve smart contract (not started — no code,
  no spec beyond the parameters the form collects).
- Deployment + testing on Core Testnet2 only.
- An independent third-party security audit, required before any
  mainnet work — not negotiable, not something a later "it's probably
  fine" judgment call can skip.
- Only after all of the above: wiring the form to an actual deploy
  transaction.

Per project rules: nothing here should be wired into the UI as if it
were a working feature until it actually is one, with tests to back
that claim.
