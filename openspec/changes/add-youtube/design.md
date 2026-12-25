# Design

## Context

YouTube Data API v3 `videos.insert` with the resumable upload protocol. Google access tokens last
about an hour; the refresh token normally stays the same. Uploads use their own quota (100 a day per
project by default).

## Goals / Non-Goals

**Goals:** video and short uploads with title, description, privacy, category, made-for-kids.

**Non-Goals:** OAuth login flow, thumbnails, playlists, scheduling (`publishAt`), tags, community posts
(not in the API), resuming an interrupted upload.

## Decisions

- **Refresh before every upload** (`POST oauth2.googleapis.com/token`, form-encoded `client_id`,
  `client_secret`, `refresh_token`, `grant_type=refresh_token`); save `refresh_token` only when Google
  returns a different one, through the publisher context from the TikTok change.
- **Resumable upload in one PUT**: `POST https://www.googleapis.com/upload/youtube/v3/videos?
  uploadType=resumable&part=snippet,status` with JSON metadata, `X-Upload-Content-Length` and
  `X-Upload-Content-Type` → session URL in `Location`; `PUT` the whole file → `201` with the video
  `id`. Alternative: multipart upload; resumable is Google's recommended path for video and allows
  resuming later.
- **Metadata in its own module** (`video-metadata.ts`), pure and unit-tested: title from first line,
  `<`/`>` replaced by `‹`/`›`, limits counted in characters (code points).
- **Reel**: same upload; link `https://www.youtube.com/shorts/<id>`. YouTube itself decides whether a
  video is a Short (vertical, short); the API has no Shorts flag.
- **Settings**: `privacyStatus`, `categoryId`, `madeForKids` (`"true"`/`"false"`); an invalid
  `privacyStatus` fails before uploading.

## Risks / Trade-offs

- [Whole file in one PUT; a dropped connection restarts the upload] → acceptable for now; resumable
  session allows adding resume later.
- [100 uploads a day per project] → Google's quota error passed through.
- [Not tested with a real channel] → requests checked in unit tests.
