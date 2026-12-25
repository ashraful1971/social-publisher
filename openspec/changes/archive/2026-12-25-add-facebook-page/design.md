# Design

## Context

Platforms implement `Platform` from `src/core/platform.ts` and live in their own folder. Media are local
file paths. The Graph API is plain HTTPS; latest version v27.0 (Nov 2026).

## Goals / Non-Goals

**Goals:** publish all four post kinds from local files with only a Page ID and Page access token;
keep the folder self-contained and fully testable without network.

**Non-Goals:** getting the token (OAuth `channels connect` is a separate backlog item), scheduling,
resumable upload of very large videos, editing or deleting posts.

## Decisions

- **Folder layout**: `index.ts` (the Platform), `facebook-publisher.ts` (one method per post kind),
  `graph-client.ts` (HTTP + Graph error handling), `credentials.ts`. Alternative: one file; rejected,
  the client is reused by every post kind and is the part tests fake.
- **`fetch` is injected** through `createFacebookPlatform({ fetch })`, defaulting to the global one.
  Tests pass a fake that records requests. Alternative: an HTTP mocking library; not needed.
- **Token in the request body or `Authorization` header, never the URL**, so it cannot leak through
  logs or error messages.
- **Endpoints** (v27.0, version set in one constant):
  - text: `POST /{page}/feed` with `message`
  - one photo: `POST /{page}/photos` multipart `source` + `message`
  - several photos: each `POST /{page}/photos` with `published=false`, then `POST /{page}/feed` with
    `message` and `attached_media[i]={"media_fbid": id}` in the given order
  - video: `POST graph-video.facebook.com/{page}/videos` multipart `source` + `description`
  - reel: `POST /{page}/video_reels` `upload_phase=start` → `video_id`; `POST rupload.facebook.com/
    video-upload/v27.0/{video_id}` binary body with `offset: 0`, `file_size`, `Authorization: OAuth`;
    then `upload_phase=finish`, `video_state=PUBLISHED`, `description`
- **Video upload: simple multipart, not the Resumable Upload API.** The resumable flow needs an App ID
  and a User token as well; multipart needs only the Page token. Alternative kept for later if large
  files fail.
- **Files are streamed with `fs.openAsBlob`**, so large videos are not read into memory.
- **URLs**: posts `https://www.facebook.com/{post_id}`, videos `https://www.facebook.com/{page}/videos/{id}`,
  reels `https://www.facebook.com/reel/{id}`.

## Risks / Trade-offs

- [No live test in this change: no real Page token here] → every request is checked against the
  documented format in unit tests; first real post is a manual check, listed in the report.
- [Multi-photo and multipart video endpoints were not in the docs fetched for this change] → they are
  long-standing Graph features; if one fails live, only that method changes.
- [Reel limits: 3–90 s, 9:16, 30 API reels per 24 h] → Facebook's error message is passed through as is.
- [Very large videos may fail with simple upload] → resumable upload can replace one method later.
