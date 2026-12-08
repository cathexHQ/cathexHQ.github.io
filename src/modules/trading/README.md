# trading

**Status: belum dimulai (not started).**

Route building and quote comparison across ArcherSwap and IceCreamSwap. Builds and validates transactions client-side before the wallet signs (fixes V1 finding F-04) — never trusts a frontend-reported transaction status as proof of success.

`dex-integrations/contracts.ts` now has verified router/factory addresses
for both DEXes (see that module's README), so the Trade page can show
*which* DEXes CATHEX will route through — but no quote-building,
routing, or swap-execution code exists yet, and the UI's trade button
is disabled on purpose.

This module is an intentional placeholder: a named boundary in the
architecture, with no implementation yet. Per project rules, nothing
here should be wired into the UI as if it were a working feature until
it actually is one, with tests to back that claim.
