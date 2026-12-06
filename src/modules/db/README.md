# db

**Status: belum dimulai (not started).**

Database schemas and migrations, split by domain (users, wallets, tokens, trades, social, squads, memberships, notifications). Migrations must be additive and reversible — never a destructive migration against production data without the owner's explicit approval.

This module is an intentional placeholder: a named boundary in the
architecture, with no implementation yet. Per project rules, nothing
here should be wired into the UI as if it were a working feature until
it actually is one, with tests to back that claim.
