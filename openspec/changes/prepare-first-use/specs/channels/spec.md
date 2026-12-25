# Spec Delta

## ADDED Requirements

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
