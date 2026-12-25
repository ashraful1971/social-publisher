# Spec Delta

## ADDED Requirements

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
