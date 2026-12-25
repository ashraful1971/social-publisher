# youtube Specification

## Purpose

Upload videos and shorts to the owner's YouTube channel as one of the connected channels.

## Requirements

### Requirement: YouTube channel credentials
A YouTube channel SHALL provide `clientId`, `clientSecret` and `refreshToken` of a Google OAuth client
with YouTube upload access. Before each upload the platform SHALL get a fresh access token, and SHALL
save a new refresh token if Google returns one. Secrets SHALL never appear in output or error messages.

#### Scenario: Missing credentials
- **WHEN** a YouTube channel lacks one of the keys
- **THEN** publishing to that channel fails naming the missing keys, and other channels are still published

#### Scenario: Refresh refused
- **WHEN** Google refuses the refresh token
- **THEN** that channel fails with Google's message and nothing is uploaded

### Requirement: Supported post kinds
The YouTube platform SHALL support video and reel posts from local files and SHALL skip text and photo posts.

#### Scenario: Video
- **WHEN** a video post is published
- **THEN** the video is uploaded and the result shows its watch link

#### Scenario: Reel
- **WHEN** a reel post is published
- **THEN** the video is uploaded and the result shows its Shorts link

### Requirement: Video details
The platform SHALL use the first line of the post text as title (at most 100 characters) and the whole
text as description (at most 5,000 characters), replacing the characters `<` and `>` that YouTube
rejects. Without text, the title SHALL be the file name. Privacy (`public`, `unlisted`, `private`;
default `public`), category and made-for-kids (default no) SHALL come from the channel settings.

#### Scenario: Long first line
- **WHEN** the first line of the text is longer than 100 characters
- **THEN** the title is cut to 100 characters and the full text is the description

#### Scenario: No text
- **WHEN** a video is posted without text
- **THEN** the title is the file name without extension

#### Scenario: Private upload
- **WHEN** the channel sets `privacyStatus` to `private`
- **THEN** the video is uploaded as private

### Requirement: YouTube errors
When Google rejects a request, publishing to that channel SHALL fail with Google's message and reason.

#### Scenario: Quota exceeded
- **WHEN** the upload limit is reached
- **THEN** that channel fails with Google's message and reason
