# Proposal

## Why

YouTube is the last platform in the first set; `social post` should upload videos and shorts to the
owner's channel along with the other channels.

## What Changes

- Add a YouTube platform that uploads a local video with the YouTube Data API (resumable upload),
  refreshing the Google access token before each upload.
- Video and reel posts; a reel is uploaded the same way (YouTube makes short vertical videos Shorts)
  and linked as a Short. Text and photo posts are skipped.
- Title from the first line of the post text (or the file name), description from the full text;
  privacy, category and made-for-kids from channel settings.

## Capabilities

### New Capabilities
- `youtube`: uploading videos and shorts to a YouTube channel, metadata rules and the credentials it needs.

### Modified Capabilities

## Impact

- New `src/platforms/youtube/`; one line in `src/platforms/index.ts`. No core change, no new dependency.
- Uses oauth2.googleapis.com and www.googleapis.com/upload/youtube/v3.
