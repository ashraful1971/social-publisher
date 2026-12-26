# Spec Delta

## ADDED Requirements

### Requirement: Media files checked first
The system SHALL check that every local media file of a post exists and is a file before publishing to
any channel; public `https://` URLs are not checked.

#### Scenario: Missing file
- **WHEN** the user runs `social post "Hi" --video ./missing.mp4`
- **THEN** nothing is published and the command fails naming the missing file

#### Scenario: URL media
- **WHEN** a photo is given as an `https://` URL
- **THEN** it is not checked on disk
