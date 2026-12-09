# profiles

**Status: scaffolded — wallet identity only.**

Avatar, username, badges, follow graph.

As of the V1-layout restyle, profile identity lives on the Wallet tab
(`src/modules/shell/pages/PortfolioPage.tsx`), matching V1's combined
profile+wallet page — there's no separate `/profile` route, same as
V1. Shows the real connected wallet address, chain, and live native
CORE balance (genuinely live, not demo), plus an honestly-real
0 Followers/0 Following rather than a fabricated count. No display
name, avatar, badges, follow graph, or auth session — no backend
exists yet, and this page says so.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
