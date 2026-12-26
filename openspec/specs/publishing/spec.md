# publishing Specification

## Purpose
Publish one post (text, photo, video or reel) to all connected channels, or to chosen ones, in one command.

## Requirements

### Requirement: Post kinds
The system SHALL accept text, photo, video and reel posts and reject an invalid post before publishing anything.

#### Scenario: Text post without text
- **WHEN** a text post has empty text
- **THEN** the system rejects it with "A text post needs text."

#### Scenario: Photo post without images
- **WHEN** a photo post has no images
- **THEN** the system rejects it

#### Scenario: Video or reel with the wrong number of files
- **WHEN** a video or reel post does not have exactly one video
- **THEN** the system rejects it

### Requirement: Publish to all or chosen channels
The system SHALL publish to every connected channel when no channel ids are given, and only to the given channels otherwise.

#### Scenario: No channels given
- **WHEN** the user runs `social post "Hello"`
- **THEN** the post is published to every connected channel

#### Scenario: Chosen channels
- **WHEN** the user runs `social post "Hello" --to fb,yt`
- **THEN** the post is published only to channels `fb` and `yt`

#### Scenario: Unknown channel id
- **WHEN** a given channel id is not connected
- **THEN** the system publishes nothing and reports the unknown id

### Requirement: Independent results per channel
The system SHALL publish to channels independently and report one result per channel: published (with URL when known), skipped or failed (with a reason).

#### Scenario: One channel fails
- **WHEN** publishing to one channel fails
- **THEN** the other channels are still published and the command exits with code 1

#### Scenario: Unsupported post kind
- **WHEN** a channel's platform does not support the post kind
- **THEN** that channel is skipped with a reason and the others are published

#### Scenario: Platform not installed
- **WHEN** a channel names a platform that is not installed
- **THEN** that channel fails with a reason

### Requirement: Media files checked first
The system SHALL check that every local media file of a post exists and is a file before publishing to
any channel; public `https://` URLs are not checked.

#### Scenario: Missing file
- **WHEN** the user runs `social post "Hi" --video ./missing.mp4`
- **THEN** nothing is published and the command fails naming the missing file

#### Scenario: URL media
- **WHEN** a photo is given as an `https://` URL
- **THEN** it is not checked on disk
