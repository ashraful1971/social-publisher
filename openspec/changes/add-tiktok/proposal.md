# Proposal

## Why

TikTok is the next platform. Its access tokens last hours and its refresh token changes on every use,
so a pasted token stops working almost at once: the tool must refresh tokens itself and save the new
ones. YouTube (1-hour Google tokens) will need the same.

## What Changes

- Platforms can save updated credentials for a channel while publishing; the channel store writes them
  back to `channels.json` safely (one write at a time, atomic replace, owner-only file permissions).
- Channels get optional non-secret `settings` (e.g. TikTok privacy level) next to `credentials`.
- Add a TikTok platform: video and reel posts from local files via Direct Post, refreshing the access
  token before each post and saving the new refresh token.
- Photo posts are skipped on TikTok for now (TikTok only accepts photos from a verified URL domain).

## Capabilities

### New Capabilities
- `tiktok`: publishing videos to a TikTok account, token refresh, privacy level.

### Modified Capabilities
- `channels`: channels can carry settings, and updated credentials are saved back to the channels file.

## Impact

- Core contract: `Platform.createPublisher(channel, context)` gains a context with `saveCredentials`;
  `Channel` gains optional `settings`; `ChannelStore` gains `saveCredentials`. Existing platforms ignore
  the context. **Core change: high risk.**
- New `src/platforms/tiktok/`. No new dependency.
