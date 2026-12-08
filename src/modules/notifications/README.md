# notifications

**Status: scaffolded — empty-state page only.**

In-app notifications and unread counts. V1 finding F-16: unread counts were readable for any address — this module must check session ownership before returning counts for an address.

`src/modules/shell/pages/NotificationsPage.tsx` exists and shows an
honest "no notifications — no backend yet" state. No backend.

This module is still mostly an intentional placeholder. Per project
rules, nothing here should be wired into the UI as if it were a working
feature until it actually is one, with tests to back that claim.
