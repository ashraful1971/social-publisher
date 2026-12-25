# facebook-page Specification

## Purpose

Publish text, photo, video and reel posts to a Facebook Page that the owner manages, as one of the
connected channels.

## Requirements

### Requirement: Facebook channel credentials
A Facebook channel SHALL provide `pageId` and `accessToken` (a Page access token) in its credentials.
The access token SHALL never appear in output, error messages or request URLs.

#### Scenario: Missing credentials
- **WHEN** a Facebook channel lacks `pageId` or `accessToken`
- **THEN** publishing to that channel fails with a message naming the missing key, and other channels are still published

### Requirement: Supported post kinds
The Facebook platform SHALL support text, photo, video and reel posts.

#### Scenario: Text post
- **WHEN** a text post is published to a Facebook channel
- **THEN** it appears on the Page's feed with the post text, and the result shows the post URL

#### Scenario: Single photo
- **WHEN** a photo post with one image is published
- **THEN** the image is uploaded from the local file with the text as its caption, and the result shows the post URL

#### Scenario: Several photos
- **WHEN** a photo post with several images is published
- **THEN** one Page post is created that contains all the images in the given order, with the text as its message

#### Scenario: Video
- **WHEN** a video post is published
- **THEN** the video is uploaded from the local file with the text as its description, and the result shows the video URL

#### Scenario: Reel
- **WHEN** a reel post is published
- **THEN** the video is uploaded as a Page reel with the text as its description and published publicly, and the result shows the reel URL

### Requirement: Facebook errors
When the Graph API rejects a request, publishing to that channel SHALL fail with Facebook's error message and code.

#### Scenario: Expired token
- **WHEN** Facebook answers with an error such as an expired token
- **THEN** the channel's result is failed with Facebook's message and code, without the token
