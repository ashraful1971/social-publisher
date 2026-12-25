# Design

## Context

LinkedIn's versioned REST API (`https://api.linkedin.com/rest/...`, header `Linkedin-Version: 202611`,
`X-Restli-Protocol-Version: 2.0.0`). Members post with `w_member_social`; organizations with the
Community Management API (`w_organization_social`). The same endpoints serve both; only `author` differs.

## Goals / Non-Goals

**Goals:** text, image, multi-image, video; member and organization authors; correct text escaping.

**Non-Goals:** OAuth (token is pasted in), mentions, articles/links with previews, documents, polls,
video captions or thumbnails.

## Decisions

- **Author URN in credentials**, not a `type` flag: the URN is what the API needs and covers both cases.
- **Text post**: `POST /rest/posts` JSON with `author`, `commentary`, `visibility: PUBLIC`,
  `distribution: {feedDistribution: MAIN_FEED, targetEntities: [], thirdPartyDistributionChannels: []}`,
  `lifecycleState: PUBLISHED`, `isReshareDisabledByAuthor: false`. The post URN comes back in the
  `x-restli-id` header; link: `https://www.linkedin.com/feed/update/<urn>/`.
- **Images**: `POST /rest/images?action=initializeUpload` `{initializeUploadRequest: {owner}}` →
  `uploadUrl`, `image` URN; `PUT` the bytes with the Bearer token. One image: `content.media.id`;
  several: `content.multiImage.images[]` in order. No status poll: a member token cannot read images.
- **Video**: `initializeUpload` with `fileSizeBytes` → `uploadInstructions` (byte ranges); `PUT` each
  range to its URL without the token, collect `ETag`s in order; `finalizeUpload` with `uploadToken`
  and `uploadedPartIds`; poll `GET /rest/videos/<urn>` until `AVAILABLE` (`PROCESSING_FAILED` fails).
  If the token is not allowed to read the video (403), stop polling and create the post.
- **Little text format**: escape `| { } @ [ ] ( ) < > # \ * _ ~` with a backslash; `#word` after a
  space or at the start becomes `{hashtag|\#|word}`.
- **Shared polling** (`src/platforms/shared/polling.ts`): interval, timeout and `sleep` injectable;
  Instagram moves to it. Alternative: copy the loop; rejected, same logic in two places.
- **Reel as video**: LinkedIn has no reel type; posting it as a video keeps "post to all" useful.

## Risks / Trade-offs

- [Member posting via `/rest/posts` is in the schema but the member guide still shows the older
  `ugcPosts` API] → if a member post is refused, only the client endpoints change.
- [Not tested with a real account] → requests checked in unit tests; first real post is a manual check.
- [Member limit 150 requests/day; video 3 s–30 min, up to 500 MB] → LinkedIn's message is passed through.
