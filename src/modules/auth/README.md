# auth

**Status: belum dimulai (not started).**

Wallet-signature login: domain-bound message, server-issued single-use nonce, session issuance. Must fix V1 findings F-02 and F-05 (replay-able, non-domain-bound signatures) from day one, not patch them in later.

This module is an intentional placeholder: a named boundary in the
architecture, with no implementation yet. Per project rules, nothing
here should be wired into the UI as if it were a working feature until
it actually is one, with tests to back that claim.
