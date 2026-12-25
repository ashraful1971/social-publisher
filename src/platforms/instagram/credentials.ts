import type { Channel } from '../../core/index.js';

export interface InstagramCredentials {
  readonly igUserId: string;
  readonly accessToken: string;
}

const REQUIRED_KEYS = ['igUserId', 'accessToken'] as const;

export function readInstagramCredentials(channel: Channel): InstagramCredentials {
  const missing = REQUIRED_KEYS.filter((key) => !channel.credentials[key]);
  if (missing.length > 0) {
    throw new Error(`Instagram channel "${channel.id}" is missing credentials: ${missing.join(', ')}.`);
  }
  const { igUserId, accessToken } = channel.credentials as Record<(typeof REQUIRED_KEYS)[number], string>;
  return { igUserId, accessToken };
}
