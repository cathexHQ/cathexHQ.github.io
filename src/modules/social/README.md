# social

**Status: scaffolded — layout only, demo data.**

Feed, posts, likes, reposts, comments. Any user-supplied display data (position, token symbol, logo) must be computed/verified server-side before being shown to others — V1 finding F-06 let a client fabricate its own profit figures.

`src/modules/shell/pages/SocialPage.tsx` renders the feed layout with a
couple of clearly-labeled fictional demo posts (a `DemoNotice` banner
states this on the page itself). No backend, no real users, no real
posts — don't read the demo content as anything other than a layout
placeholder.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
