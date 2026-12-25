# Proposal

## Why

The CLI can post to "all connected channels", but no platform exists yet, so nothing can actually be
published. A Facebook Page is the first platform because its API supports every post kind we have.

## What Changes

- Add a Facebook Page platform that publishes text, photo (one or more images), video and reel posts
  from local files to a Page, using a Page access token stored with the channel.
- Register it as an installed platform, so `social post` publishes to channels with `"platform": "facebook"`.
- Report the published post's URL, and Facebook's own error message when publishing fails.

## Capabilities

### New Capabilities
- `facebook-page`: publishing each post kind to a Facebook Page and the credentials a Facebook channel needs.

### Modified Capabilities

## Impact

- New folder `src/platforms/facebook/`; one line in `src/platforms/index.ts`.
- No change to core or features. No new runtime dependency (uses Node's built-in `fetch`).
- Calls Meta's Graph API (graph.facebook.com, graph-video.facebook.com, rupload.facebook.com).
