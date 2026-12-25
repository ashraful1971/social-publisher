# instagram Specification

## Purpose

Publish photo, carousel and reel posts to an Instagram professional (creator or business) account as
one of the connected channels.

## Requirements

### Requirement: Instagram channel credentials
An Instagram channel SHALL provide `igUserId` (the Instagram professional account ID) and
`accessToken` (a Page access token of the linked Facebook Page). The token SHALL never appear in
output, error messages or request URLs.

#### Scenario: Missing credentials
- **WHEN** an Instagram channel lacks `igUserId` or `accessToken`
- **THEN** publishing to that channel fails with a message naming the missing key, and other channels are still published

### Requirement: Supported post kinds
The Instagram platform SHALL support photo, video and reel posts, and SHALL NOT support text posts.

#### Scenario: Text post
- **WHEN** a text post is published to all channels
- **THEN** Instagram channels are skipped with a reason

#### Scenario: Single image
- **WHEN** a photo post with one public image URL is published
- **THEN** an image post is published with the text as caption, and the result shows its link

#### Scenario: Several images
- **WHEN** a photo post with several public image URLs is published
- **THEN** one carousel post is published with the images in the given order and the text as caption

#### Scenario: Local image
- **WHEN** a photo post uses a local image file
- **THEN** that channel fails with a message saying Instagram needs a public https URL for images

#### Scenario: Video or reel
- **WHEN** a video or reel post with a local video file is published
- **THEN** the video is uploaded and published as a reel with the text as caption, and the result shows its link

### Requirement: Processing and errors
The platform SHALL wait for Instagram to finish processing media before publishing, and SHALL fail
the channel with Instagram's message when processing fails, does not finish in time, or a request is rejected.

#### Scenario: Processing fails
- **WHEN** Instagram reports a media container as ERROR or EXPIRED
- **THEN** that channel fails without publishing

#### Scenario: Processing takes too long
- **WHEN** a container is not ready within the time limit
- **THEN** that channel fails with a message saying processing did not finish in time
