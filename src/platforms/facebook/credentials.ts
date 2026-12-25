import type { Channel } from '../../core/index.js';

export interface FacebookCredentials {
  readonly pageId: string;
  readonly accessToken: string;
}

const REQUIRED_KEYS = ['pageId', 'accessToken'] as const;

export function readFacebookCredentials(channel: Channel): FacebookCredentials {
  const missing = REQUIRED_KEYS.filter((key) => !channel.credentials[key]);
  if (missing.length > 0) {
    throw new Error(`Facebook channel "${channel.id}" is missing credentials: ${missing.join(', ')}.`);
  }
  const { pageId, accessToken } = channel.credentials as Record<(typeof REQUIRED_KEYS)[number], string>;
  return { pageId, accessToken };
}
