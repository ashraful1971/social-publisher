# Backlog

## Now

## Next
Order not decided yet.
- Media host for local images, so `--photo ./a.jpg` works for Instagram (needs a storage choice, e.g. S3/R2). Done when a local image posts to Instagram.
- Check local media files before publishing. Done when a missing file stops the command with a clear message before any channel is posted to (today Facebook says "Unable to open file as blob").
- YouTube: video and short. Done when `social post` uploads a video and a short.
- Connect a channel from the CLI (OAuth). Done when `social channels connect <platform>` saves a working channel.

## Later
- TikTok photo posts (TikTok pulls photos only from a verified URL domain)
- Scheduling
- REST API, MCP server or UI on top of the same core

## Done
- TikTok: video and reel with automatic token refresh (unit-tested; first real post still to check)
- LinkedIn: text, photos, video, profile or company page (unit-tested; first real post still to check)
- Instagram: photo, carousel, reel (unit-tested; first real post still to check)
- Facebook page: text, photo, video, reel (unit-tested; first real post to a Page still to check)
- Project setup: core, `post` and `channels list` commands, tests, OpenSpec
