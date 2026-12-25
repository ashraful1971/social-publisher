# Design

## Context

Instagram publishes in two steps: create a media container, then `media_publish` it. Images are
always given as public URLs. Local video files can only be uploaded with the resumable flow, which
needs Facebook Login (a Page access token, graph.facebook.com + rupload.facebook.com).

## Goals / Non-Goals

**Goals:** photo, carousel and reel publishing; local video upload; same shared Graph client as Facebook.

**Non-Goals:** hosting local images (needs a storage choice; backlog item), stories, Instagram Login
(graph.instagram.com), user tags, cover images, OAuth.

## Decisions

- **Facebook Login, not Instagram Login.** Only Facebook Login supports uploading local video files;
  it also reuses the Page token flow of the Facebook platform. Alternative: Instagram Login needs no
  linked Page, but every file, videos included, would need a public URL.
- **Shared `src/platforms/meta/graph-client.ts`.** Both platforms use the same Graph conventions.
  Error messages carry the platform label. GET requests send the token in an `Authorization: OAuth` header.
- **Video and reel are both published as `REELS`.** Instagram no longer has standalone feed videos.
- **Flow:**
  - image: `POST /{ig}/media` `image_url`, `caption`
  - carousel: each image `POST /{ig}/media` `image_url`, `is_carousel_item=true`; then
    `media_type=CAROUSEL`, `children=id1,id2`, `caption`
  - reel: `POST /{ig}/media` `upload_type=resumable`, `media_type=REELS`, `caption` → `{id, uri}`;
    `POST {uri}` binary body with `offset: 0`, `file_size`, `Authorization: OAuth`
  - every container: poll `GET /{container}?fields=status_code` until `FINISHED`; `ERROR`/`EXPIRED` fail
  - `POST /{ig}/media_publish` `creation_id` → media id; then `GET /{media}?fields=permalink` for the link
- **Polling**: every 5 s, up to 5 minutes; interval, limit and `sleep` are injectable so tests run instantly.
- **Link is best effort**: if the permalink request fails after publishing, the post is still reported published, without a link.

## Risks / Trade-offs

- [Local images fail] → clear error message; media host is the next backlog item.
- [Not tested against a real account] → requests checked in unit tests; first real post is a manual check.
- [Rate limit: 100 (or 50) posts per 24 h; JPEG only for images] → Instagram's message is passed through.
