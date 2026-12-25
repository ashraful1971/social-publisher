# Design

## Context

Platforms publish with credentials pasted into `channels.json`. Only the owner can complete a real
login, so the tool must make that easy and make it easy to confirm a channel works before posting.

## Goals / Non-Goals

**Goals:** no partial posts from bad paths; credential check per channel; OAuth login for the two
platforms whose refresh tokens need it; installable command; CI.

**Non-Goals:** OAuth login for Facebook, Instagram and LinkedIn (their developer tools issue tokens
directly; covered by the guide), a local callback server, encrypted credential storage.

## Decisions

- **File check in the publishing feature**, through a small `MediaFiles` dependency (default: `fs.stat`),
  so tests and future callers (REST, MCP) can supply their own. URLs are skipped.
- **`Publisher.verify?(): Promise<string>`** returns a short account description. Optional, so a
  platform can add it later. Per platform: Facebook `GET /{page}?fields=name`; Instagram
  `GET /{ig}?fields=username`; LinkedIn `GET /v2/userinfo` (401 = invalid token; 403 = token valid but
  no profile scope); TikTok refresh + `creator_info` (username, privacy options); YouTube token refresh.
- **One `publisherContext(channel, store)` helper** used by publishing and checking.
- **`Platform.connector?: AccountConnector`** with `authorizationUrl({clientId, redirectUri, state})`
  and `exchangeCode({clientId, clientSecret, redirectUri, code})` returning the channel credentials.
  The CLI command is generic; platforms own their URLs and credential keys.
  - TikTok: `https://www.tiktok.com/v2/auth/authorize/` (`client_key`, `scope=user.info.basic,video.publish`,
    `response_type=code`, `redirect_uri`, `state`); exchange `POST /v2/oauth/token/`
    `grant_type=authorization_code`. Redirect URI: a registered https URL.
  - YouTube: `https://accounts.google.com/o/oauth2/v2/auth` (`scope=youtube.upload`, `access_type=offline`,
    `prompt=consent`); exchange `POST oauth2.googleapis.com/token`. Redirect URI: `http://localhost`
    for a Desktop OAuth client.
- **Paste-back instead of a callback server**: works on a laptop and on a headless server, with any
  registered redirect URI. A random `state` is checked.
- **`ChannelStore.saveChannel(channel)`** adds or replaces by id, with the same safe write as credentials.
- **Packaging**: `files: ["dist"]`, `prepare: npm run build`; install with `npm install && npm link`.

## Risks / Trade-offs

- [Real logins cannot be tested here] → URL building and code exchange unit-tested; first real connect is a manual check.
- [Core contract additions] → optional members; existing platforms unchanged.
