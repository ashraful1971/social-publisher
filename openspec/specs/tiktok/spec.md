# tiktok Specification

## Purpose

Publish videos to a TikTok account as one of the connected channels, keeping its short-lived tokens
fresh without the owner's help.

## Requirements

### Requirement: TikTok channel credentials
A TikTok channel SHALL provide `clientKey`, `clientSecret` and `refreshToken`. Before each post the
platform SHALL get a new access token and save the new refresh token TikTok returns. Secrets SHALL
never appear in output or error messages.

#### Scenario: Missing credentials
- **WHEN** a TikTok channel lacks one of the keys
- **THEN** publishing to that channel fails naming the missing keys, and other channels are still published

#### Scenario: Token refreshed and saved
- **WHEN** a video is published to a TikTok channel
- **THEN** the refresh token TikTok returns replaces the old one in the channels file, even if publishing then fails

#### Scenario: Refresh refused
- **WHEN** TikTok refuses the refresh token
- **THEN** that channel fails with TikTok's message and nothing is uploaded

### Requirement: Supported post kinds
The TikTok platform SHALL support video and reel posts from local files, and SHALL skip text and photo posts.

#### Scenario: Video or reel
- **WHEN** a video or reel post is published
- **THEN** the file is uploaded and published with the text as caption, and the channel's result is published

#### Scenario: Photo post
- **WHEN** a photo post is published to all channels
- **THEN** TikTok channels are skipped with a reason

### Requirement: Privacy level
The platform SHALL publish with the channel's `privacyLevel` setting when set, otherwise public if the
account allows it, otherwise private (`SELF_ONLY`). A setting the account does not allow SHALL fail the channel.

#### Scenario: Unaudited app
- **WHEN** the channel sets `privacyLevel` to `SELF_ONLY`
- **THEN** the video is published visible only to the account owner

#### Scenario: Setting not allowed
- **WHEN** `privacyLevel` is not one of the account's options
- **THEN** that channel fails listing the allowed options, and nothing is uploaded

### Requirement: Processing result
The platform SHALL wait until TikTok reports the post published, and SHALL fail the channel with
TikTok's reason when it reports FAILED or does not finish in time.

#### Scenario: Published with a link
- **WHEN** TikTok reports PUBLISH_COMPLETE with a public post id
- **THEN** the result shows the link to the video

#### Scenario: Rejected
- **WHEN** TikTok reports FAILED with a reason
- **THEN** that channel fails with that reason
