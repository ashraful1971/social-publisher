import type { Channel } from '../../core/index.js';

export interface LinkedInCredentials {
  /** `urn:li:person:<id>` for a profile, `urn:li:organization:<id>` for a company page. */
  readonly author: string;
  readonly accessToken: string;
}

const REQUIRED_KEYS = ['author', 'accessToken'] as const;
const AUTHOR_URN = /^urn:li:(person|organization):[^:\s]+$/;

export function readLinkedInCredentials(channel: Channel): LinkedInCredentials {
  const missing = REQUIRED_KEYS.filter((key) => !channel.credentials[key]);
  if (missing.length > 0) {
    throw new Error(`LinkedIn channel "${channel.id}" is missing credentials: ${missing.join(', ')}.`);
  }
  const { author, accessToken } = channel.credentials as Record<(typeof REQUIRED_KEYS)[number], string>;
  if (!AUTHOR_URN.test(author)) {
    throw new Error(
      `LinkedIn channel "${channel.id}": author must be urn:li:person:<id> or urn:li:organization:<id>.`,
    );
  }
  return { author, accessToken };
}
