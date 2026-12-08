# portfolio

**Status: working (native balance only).**

CORE and Core-chain token balances, valuation, and transaction history, read live from chain — not a cached number that silently goes stale (V1 finding F-15: portfolio P&L used stale prices).

## What's real right now

The Portfolio page calls `blockchain/nativeBalance.ts`'s
`fetchNativeBalance`, which asks the connected wallet's own provider for
`eth_getBalance` directly — genuinely live, not demo data, and it works
even though this workspace's own sandboxed network can't reach Core's
RPC, because the call runs in the user's browser against their wallet's
RPC. 13 passing tests (balance parsing + amount formatting).

## What's still missing

- **Token balances.** No verified Core token-list source exists yet
  (see `token-discovery/README.md`), so there's nothing to match
  on-chain token balances against — shown as an honest "not available"
  note, not a zero or a guess.
- **Valuation (USD/price).** Needs a price source — not decided yet.
- **Transaction history.** Needs either an indexer or Core-chain log
  scanning — not started.

This module is partially real now. Per project rules, nothing here
should be shown as if it were live data until it actually is, with
tests to back that claim.
