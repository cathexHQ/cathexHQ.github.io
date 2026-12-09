# token-discovery

**Status: scaffolded (validation only — no live data source wired up yet).**

Core-only token list, search, and trending. Must enforce the Core
Chain whitelist from `blockchain/core-chain.ts` before any token is
shown — never trust a third-party token list unfiltered (this caused
V1 finding F-03).

## What's real right now

`validate.ts` — `validateCoreToken` / `isCoreToken` / `partitionCoreTokens`
/ `assertCoreToken`. Rejects anything not on Core mainnet (1116) or
Core Testnet2 (1114), including the deprecated old Testnet (1115) and
otherwise-plausible tokens from other chains (BNB Chain, Polygon,
Ethereum mainnet, etc.). 9 passing tests. This runs with no network
call — it's the synchronous gate every row has to pass before it's
ever rendered, independent of wherever the row came from.

`types.ts` defines `TokenSource` — the interface a live data source
will implement — but **no implementation exists yet.**

As of the V1-layout restyle, this lives on the Coins tab
(`src/modules/shell/pages/MarketsPage.tsx`, matching V1's `/markets`
route and its Priced/DEX/Most holders/All tabs — previously this was
called `DiscoverPage.tsx`, renamed to match V1's actual naming). It
shows an honest empty state explaining this, rather than a list of
invented tokens — a fabricated contract address or token name on a
trading app could genuinely mislead someone into trusting it, so this
module does not ship fake rows even for layout purposes.

## Why there's no live data source yet

The project rules forbid inventing an API or wiring up unverified
data. Researching this (2026-12-07) found real candidates, but none
fully confirmed as ready to wire up in the time available:

- **CoinGecko on-chain API** (GeckoTerminal-based,
  https://docs.coingecko.com/docs/querying-onchain-data) has a
  `/onchain/networks` endpoint and per-network pool/token endpoints.
  Whether it has an entry for Core specifically was not confirmed —
  the networks list itself wasn't readable from this session.
- **CoinMarketCap DexScan** confirmed to track Core Chain: pages like
  `coinmarketcap.com/dexscan/core/0xc81ca7d9...` exist and use `core`
  as the chain slug. CoinMarketCap's API access generally needs a paid
  key, which this project doesn't have configured.
- **DappRadar** shows live DEX activity on Core
  (`dappradar.com/chain/core`), useful for spot-checking which DEXs
  are actually active, but isn't itself a token-listing API CATHEX
  would query from the app.

**Next step, before writing a `TokenSource` implementation:** confirm
with the owner which of these (or another source) to use, and verify
its exact Core network id/slug and response shape directly — not from
a cached search snippet — before any code treats its output as real
market data.

## Ground rule either way

Whatever source gets wired up, every token it returns goes through
`validateCoreToken` before it's shown, stored, or traded. An API
occasionally returning a cross-chain duplicate or a malformed row is
expected, not a bug to special-case around.
