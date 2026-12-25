import type { Channel } from '../../core/index.js';

export interface YouTubeCredentials {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly refreshToken: string;
}

const REQUIRED_KEYS = ['clientId', 'clientSecret', 'refreshToken'] as const;

export function readYouTubeCredentials(channel: Channel): YouTubeCredentials {
  const missing = REQUIRED_KEYS.filter((key) => !channel.credentials[key]);
  if (missing.length > 0) {
    throw new Error(`YouTube channel "${channel.id}" is missing credentials: ${missing.join(', ')}.`);
  }
  const { clientId, clientSecret, refreshToken } = channel.credentials as Record<(typeof REQUIRED_KEYS)[number], string>;
  return { clientId, clientSecret, refreshToken };
}
