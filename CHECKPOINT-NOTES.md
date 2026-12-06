# V1 source checkpoint

This branch replaces the opaque `CATHEX-GITHUB-SOURCE.zip` (as shipped
on `main`) with its actual extracted source files, as real, reviewable
git history. No application code was modified — this is a pure
extraction checkpoint, matching commit `e8661d6` on `main`.

## What was intentionally left out

The zip's top-level `attachments/` folder (~6.9 MB of pasted screenshots
and text from the original Grok App Builder development session) was
**not** extracted here. The Fase 1 security audit
(https://claude.ai/artifact/FLexZE72q6oARZSYKmfa5z, finding F-19) noted
that these reference screenshots show other people's CATHEX accounts.
Unpacking them into individually browsable files would make that more
visible on GitHub than it already is inside the zip, so they were
excluded pending an explicit decision from the owner on whether/how to
handle them (redact, keep private, or confirm they're fine to publish).

Everything else from the zip — application source (`src/`, `server/`),
config, `migrations/`, and legitimate app assets in `public/` (logos,
NFT accessory art, favicons) — is included unchanged.

## Purpose

This is "Tahap 0" of the security hardening roadmap from the Fase 1
audit: a clean baseline to apply the hardening fixes (F-01 through
F-20) against as real, reviewable commits, rather than patching inside
a zip. No hardening fixes have been applied yet on this branch.

`main` is untouched by this checkpoint.
