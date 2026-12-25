# Proposal

## Why

LinkedIn is the next platform on the backlog; `social post` should reach a LinkedIn profile or company page.

## What Changes

- Add a LinkedIn platform that posts as a member (personal profile) or an organization (company page),
  chosen by the channel's `author` URN, using LinkedIn's versioned Posts, Images and Videos APIs.
- Text, single image, multi-image (2–20), and video posts from local files; reels are posted as videos.
- Post text is converted to LinkedIn's "little" text format so reserved characters are not lost and
  `#tags` stay hashtags.
- Move the status-polling helper to `src/platforms/shared/`, used by Instagram and LinkedIn.

## Capabilities

### New Capabilities
- `linkedin`: publishing text, image, multi-image and video posts to a LinkedIn member or organization, and the credentials it needs.

### Modified Capabilities

## Impact

- New `src/platforms/linkedin/` and `src/platforms/shared/polling.ts`; Instagram uses the shared helper; one line in `src/platforms/index.ts`.
- No core or feature change. No new dependency. Calls api.linkedin.com and LinkedIn upload URLs.
