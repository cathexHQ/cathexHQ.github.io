# profiles

**Status: scaffolded — wallet identity only.**

Avatar, username, badges, follow graph.

`src/modules/shell/pages/ProfilePage.tsx` shows the real connected
wallet address and chain id (genuinely live, not demo). No display
name, avatar, badges, follow graph, or auth session — no backend exists
yet, and this page says so.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
