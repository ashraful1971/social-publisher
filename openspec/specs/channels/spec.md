# channels Specification

## Purpose
Keep the list of connected channels (one account on one platform) and their credentials.

## Requirements

### Requirement: Channels file
The system SHALL read connected channels from `channels.json` in `$SOCIAL_PUBLISHER_HOME` (default `~/.social-publisher`).

#### Scenario: No file yet
- **WHEN** the channels file does not exist
- **THEN** the system treats it as no channels connected

#### Scenario: Invalid channel
- **WHEN** a channel in the file has no id, platform or name
- **THEN** the system stops with an error naming that channel

### Requirement: List channels
The system SHALL list connected channels with `social channels list`.

#### Scenario: Channels connected
- **WHEN** the user runs `social channels list`
- **THEN** each channel is shown with its id, platform and name
