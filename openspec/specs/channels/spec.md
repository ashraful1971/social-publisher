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

### Requirement: Channel settings
The system SHALL accept optional non-secret `settings` (string values) on a channel next to its `credentials`; missing settings default to empty.

#### Scenario: Settings read
- **WHEN** a channel in the file has `"settings": {"privacyLevel": "SELF_ONLY"}`
- **THEN** the platform receives that setting

### Requirement: Save updated credentials
The system SHALL save credentials that a platform renews while publishing back to the channels file,
replacing only the changed keys, keeping every other channel and field, and keeping the file readable
only by its owner.

#### Scenario: Rotated token saved
- **WHEN** a platform renews a channel's refresh token while publishing
- **THEN** the new token is in the channels file afterwards and all other channels are unchanged

#### Scenario: Two channels renew at the same time
- **WHEN** two channels save new credentials during the same publish
- **THEN** both changes are in the file afterwards

#### Scenario: Interrupted write
- **WHEN** writing the file fails part-way
- **THEN** the previous file is left intact
