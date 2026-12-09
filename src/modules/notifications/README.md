# notifications

**Status: scaffolded — empty-state page only.**

In-app notifications and unread counts. V1 finding F-16: unread counts were readable for any address — this module must check session ownership before returning counts for an address.

As of the V1-layout restyle, notifications live in the header bell
(`src/modules/shell/NotifyBell.tsx`), matching V1 — which has a bell
in its shell, not a separate notifications route. Shows an honest "no
notifications — social module not connected to any backend" empty
state. No backend.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
