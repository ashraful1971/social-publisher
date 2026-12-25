import type { Channel } from '../../core/index.js';

export interface TikTokCredentials {
  readonly clientKey: string;
  readonly clientSecret: string;
  readonly refreshToken: string;
}

const REQUIRED_KEYS = ['clientKey', 'clientSecret', 'refreshToken'] as const;

export function readTikTokCredentials(channel: Channel): TikTokCredentials {
  const missing = REQUIRED_KEYS.filter((key) => !channel.credentials[key]);
  if (missing.length > 0) {
    throw new Error(`TikTok channel "${channel.id}" is missing credentials: ${missing.join(', ')}.`);
  }
  const { clientKey, clientSecret, refreshToken } = channel.credentials as Record<(typeof REQUIRED_KEYS)[number], string>;
  return { clientKey, clientSecret, refreshToken };
}
