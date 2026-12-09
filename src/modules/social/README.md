# social

**Status: scaffolded — layout only, demo data.**

Feed, posts, likes, reposts, comments. Any user-supplied display data (position, token symbol, logo) must be computed/verified server-side before being shown to others — V1 finding F-06 let a client fabricate its own profit figures.

As of the V1-layout restyle, the feed lives on the home page
(`src/modules/shell/pages/HomePage.tsx`), matching V1's real IA, which
has no separate `/social` route — Callouts is the home route. Tabs:
Callouts/Following/People/Desk, a composer, and honest empty states
(no fabricated posts; publishing shows a clear "not connected to a
social backend" notice instead of faking a post). No backend, no real
users yet.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
