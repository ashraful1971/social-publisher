# linkedin Specification

## Purpose

Publish text, image, multi-image and video posts to a LinkedIn personal profile or company page as one
of the connected channels.

## Requirements

### Requirement: LinkedIn channel credentials
A LinkedIn channel SHALL provide `author` (`urn:li:person:<id>` or `urn:li:organization:<id>`) and
`accessToken`. The token SHALL never appear in output or error messages.

#### Scenario: Missing or invalid credentials
- **WHEN** a LinkedIn channel lacks `author` or `accessToken`, or `author` is not a person or organization URN
- **THEN** publishing to that channel fails with a message saying what is wrong, and other channels are still published

### Requirement: Supported post kinds
The LinkedIn platform SHALL support text, photo, video and reel posts; a reel is posted as a video.

#### Scenario: Text post
- **WHEN** a text post is published
- **THEN** a public post appears on the author's feed and the result shows its link

#### Scenario: One image
- **WHEN** a photo post with one local image is published
- **THEN** the image is uploaded and posted with the text

#### Scenario: Several images
- **WHEN** a photo post with 2 to 20 local images is published
- **THEN** one post with all images in the given order is published

#### Scenario: Video or reel
- **WHEN** a video or reel post with a local video file is published
- **THEN** the video is uploaded, processed and posted with the text

### Requirement: Post text formatting
The platform SHALL publish the post text exactly as written: reserved characters are escaped and
`#word` hashtags remain hashtags.

#### Scenario: Reserved characters
- **WHEN** the text contains characters such as `(`, `)`, `*` or `@`
- **THEN** they appear in the post as written, and the post is not cut short

#### Scenario: Hashtags
- **WHEN** the text contains `#launch`
- **THEN** it is posted as the hashtag `launch`

### Requirement: LinkedIn errors
When LinkedIn rejects a request or video processing fails, publishing to that channel SHALL fail with
LinkedIn's message and HTTP status.

#### Scenario: Video processing fails
- **WHEN** LinkedIn reports the uploaded video as PROCESSING_FAILED
- **THEN** that channel fails and no post is created
