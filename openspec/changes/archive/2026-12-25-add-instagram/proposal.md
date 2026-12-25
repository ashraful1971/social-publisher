# Proposal

## Why

Instagram (creator account) is the next platform on the backlog. `social post` should reach it along
with the other connected channels.

## What Changes

- Add an Instagram platform for professional (creator or business) accounts linked to a Facebook Page,
  using a Page access token.
- Photo posts: one image becomes an image post, several become a carousel. Images must be public
  `https://` URLs (Instagram fetches them itself); a local image fails with a clear message.
- Video and reel posts: uploaded from a local file and published as a reel.
- Text posts are skipped: Instagram has no text-only posts.
- Move the Graph API client to `src/platforms/meta/`, shared by Facebook and Instagram.

## Capabilities

### New Capabilities
- `instagram`: publishing photo, carousel and reel posts to an Instagram professional account and the credentials it needs.

### Modified Capabilities

## Impact

- New folders `src/platforms/instagram/` and `src/platforms/meta/` (moved from facebook); one line in `src/platforms/index.ts`.
- No core or feature change. No new dependency.
