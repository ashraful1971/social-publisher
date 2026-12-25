import { openAsBlob } from 'node:fs';
import type { Channel, Platform, PublisherContext } from '../../core/index.js';
import { readYouTubeCredentials } from './credentials.js';
import { YouTubeClient } from './youtube-client.js';
import type { OpenFile } from './youtube-publisher.js';
import { YouTubePublisher } from './youtube-publisher.js';

export interface YouTubePlatformOptions {
  readonly fetch?: typeof fetch;
  readonly openFile?: OpenFile;
}

/**
 * YouTube channel: video and Shorts uploads.
 * Credentials: `clientId`, `clientSecret`, `refreshToken` of a Google OAuth client.
 * Settings (optional): `privacyStatus` (public, unlisted, private), `categoryId`, `madeForKids` ("true"/"false").
 */
export function createYouTubePlatform(options: YouTubePlatformOptions = {}): Platform {
  return {
    id: 'youtube',
    capabilities: { kinds: ['video', 'reel'] },
    createPublisher(channel: Channel, context: PublisherContext) {
      const credentials = readYouTubeCredentials(channel);
      return new YouTubePublisher({
        client: new YouTubeClient(options.fetch ?? globalThis.fetch, [credentials.clientSecret, credentials.refreshToken]),
        credentials,
        channel,
        context,
        openFile: options.openFile ?? ((path) => openAsBlob(path)),
      });
    },
  };
}

export const youTubePlatform = createYouTubePlatform();
