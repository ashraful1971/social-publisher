# Design

## Context

Platforms get only a `Channel` today and cannot persist anything. TikTok's access token lasts hours
(docs say 2 h; example shows 24 h) and each refresh returns a new refresh token that replaces the old.

## Goals / Non-Goals

**Goals:** a general way for platforms to save renewed credentials; TikTok video publishing.

**Non-Goals:** OAuth login flow (`channels connect` is a backlog item), TikTok photo posts (need a
verified URL domain), drafts/inbox upload, caching access tokens between runs.

## Decisions

- **`createPublisher(channel, context)` with `context.saveCredentials(partial)`**. The publishing
  feature builds the context from the `ChannelStore`, so platforms never see the store. Alternatives:
  give platforms the store (couples them to storage); return renewed credentials in the receipt (lost
  when publishing fails after a refresh, and the old refresh token is already dead).
- **`ChannelStore.saveCredentials(id, partial)` merges keys.** The JSON store serialises writes through
  a promise chain (parallel channels publish at once), re-reads the file inside the lock, writes a temp
  file with mode 0600 and renames it over the original.
- **`Channel.settings`** (optional, string map) for non-secret options; keeps secrets and options apart.
- **TikTok flow**: refresh (`POST /v2/oauth/token/`, form-encoded) → save new refresh token at once →
  `creator_info/query` (required before every post; gives privacy options and username) → `video/init`
  with `FILE_UPLOAD` → `PUT` chunks with `Content-Range` → poll `status/fetch` until `PUBLISH_COMPLETE`.
- **Chunks**: files up to 64 MB in one chunk; larger in 10,000,000-byte chunks, count =
  floor(size / chunk), the last chunk takes the remainder (TikTok's documented rule).
- **Link**: `https://www.tiktok.com/@<username>/video/<post id>` when TikTok returns a public post id
  (not documented, standard TikTok URL); otherwise no link.
- **Brand toggles** sent as false; comments, duet and stitch left to account defaults.

## Risks / Trade-offs

- [Core contract change] → additive: existing platforms compile unchanged; covered by new store and feature tests.
- [Unaudited apps can only post privately] → `privacyLevel: SELF_ONLY` documented; TikTok's error passed through.
- [Moderation can delay PUBLISH_COMPLETE past the wait limit] → failure message gives the publish id and says to check the profile.
- [Not tested with a real account] → requests checked in unit tests.
