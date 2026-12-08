# dex-integrations

**Status: scaffolded — verified addresses, no swap logic yet.**

Thin adapters over ArcherSwap and IceCreamSwap's actual router/factory contracts.

## What's real right now

`contracts.ts` — `ARCHERSWAP` and `ICECREAMSWAP` constants with router +
factory addresses, each with a `sourceUrl` and `crossCheckedVia` list so
anyone can re-verify them. 10 passing tests (address format, chain id,
source documentation present).

Verified 2026-12-07:
- **ArcherSwap** — addresses read from ArcherSwap's own developer docs
  (https://docs.archerswap.finance/developer-resources/smart-contracts).
  Cross-checked via DefiLlama (https://defillama.com/protocol/archerswap),
  which independently confirms ArcherSwap operates on Core only. Also
  corroborated by a third, unrelated source: Memeko
  (https://www.memeko.fun), an existing Core-chain bonding-curve
  launchpad, states its tokens graduate to ArcherSwap — consistent with
  ArcherSwap being a real, active Core DEX.
- **IceCreamSwap** — addresses read from IceCreamSwap's own wiki, under
  a section explicitly titled "Core Blockchain Mainnet"
  (https://wiki.icecreamswap.com/intro/contracts/v2). Cross-checked via
  CoinMarketCap, CoinGecko, and DefiLlama
  (https://defillama.com/protocol/icecreamswap), all of which separately
  track "IceCreamSwap (Core)" as a distinct Core-chain DEX.

## What's still missing

- **No on-chain bytecode check.** Neither address has been confirmed
  via `eth_getCode` against a real Core RPC — this workspace's outbound
  network is restricted to package registries and GitHub, so
  `rpc.coredao.org` isn't reachable from here (confirmed: refused by the
  egress proxy). Do this from the running app or via
  https://scan.coredao.org before any swap-execution code ships.
- **No ABI.** Addresses only, on purpose — a wrong ABI guess should
  never silently ride along with a correct address.
- **No quote-building, routing, or swap execution.** That's the
  `trading` module's job, and it hasn't started.

Per project rules: nothing here should be wired into the UI as if it
were a working swap path until it actually is one, with tests to back
that claim.
