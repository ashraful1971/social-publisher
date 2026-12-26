# Proposal

## Why

Every platform is built, but first use is still risky or blocked: a missing file posts to some channels
and fails others; there is no way to know a channel works without posting; TikTok (and, in practice,
YouTube) refresh tokens can only be obtained through an OAuth login the tool does not offer; and the
CLI is not installable as a command.

## What Changes

- `social post` checks local media files before publishing and stops, posting nowhere, if one is missing.
- `social channels check [ids]` verifies each channel's credentials without posting and shows the
  account it would post to.
- `social channels connect <platform>` runs the OAuth login for TikTok and YouTube (open a link, paste
  back the address the browser lands on) and saves the channel with its refresh token.
- Installable `social` command (`npm link`), package contents limited to the build, CI running the gates.
- A step-by-step guide to getting credentials for every platform.

## Capabilities

### New Capabilities

### Modified Capabilities
- `publishing`: media files are checked before any channel is published.
- `channels`: check channels without posting; connect TikTok and YouTube channels by OAuth login.

## Impact

- Core: `Publisher.verify?()` and `Platform.connector?` (both optional; platforms without them still work).
- Channel store gains `saveChannel` (add or replace a channel).
- New CLI commands; `.github/workflows/ci.yml`; `docs/getting-credentials.md`.
