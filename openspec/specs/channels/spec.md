# channels Specification

## Purpose
Keep the list of connected channels (one account on one platform) and their credentials.

## Requirements

### Requirement: Channels file
The system SHALL read connected channels from `channels.json` in `$SOCIAL_PUBLISHER_HOME` (default: the `data/` folder of the project).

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

### Requirement: Check channels without posting
The system SHALL check connected channels with `social channels check [ids]`, without posting, and show
for each one whether its credentials work and which account it would post to. Renewed credentials are
saved as when publishing.

#### Scenario: Working channel
- **WHEN** a channel's credentials are accepted
- **THEN** it is shown as ok with the account name or a short description

#### Scenario: Broken channel
- **WHEN** a channel's credentials are missing or refused
- **THEN** it is shown as failed with the reason, other channels are still checked, and the command exits with code 1

#### Scenario: Platform cannot check
- **WHEN** a channel's platform has no way to check credentials
- **THEN** it is shown as not checked

### Requirement: Connect a channel by OAuth login
The system SHALL connect TikTok and YouTube channels with `social channels connect <platform>`: it shows
an authorization link, reads the address the browser lands on after approval, exchanges the code for
tokens, and saves the channel with its credentials, replacing a channel with the same id.

#### Scenario: Successful connection
- **WHEN** the user approves access and pastes the address the browser landed on
- **THEN** the channel is saved with a refresh token and `social channels list` shows it

#### Scenario: Wrong state or denied access
- **WHEN** the pasted address has a different `state`, an `error`, or no `code`
- **THEN** nothing is saved and the command fails with the reason

#### Scenario: Unsupported platform
- **WHEN** the platform has no login flow
- **THEN** the command fails and points to the credentials guide
