import { openAsBlob } from 'node:fs';
import type { Channel, Platform } from '../../core/index.js';
import type { PollOptions } from '../shared/polling.js';
import { DEFAULT_POLL_OPTIONS } from '../shared/polling.js';
import { readLinkedInCredentials } from './credentials.js';
import { LinkedInClient } from './linkedin-client.js';
import { LinkedInPublisher } from './linkedin-publisher.js';
import type { OpenFile } from './media-uploader.js';
import { LinkedInMediaUploader } from './media-uploader.js';

export interface LinkedInPlatformOptions {
  readonly fetch?: typeof fetch;
  readonly openFile?: OpenFile;
  readonly poll?: Partial<PollOptions>;
}

/**
 * LinkedIn personal profile or company page.
 * Channel credentials: `author` (`urn:li:person:<id>` or `urn:li:organization:<id>`) and `accessToken`.
 */
export function createLinkedInPlatform(options: LinkedInPlatformOptions = {}): Platform {
  const poll = { ...DEFAULT_POLL_OPTIONS, ...options.poll };
  const openFile = options.openFile ?? ((path: string) => openAsBlob(path));
  return {
    id: 'linkedin',
    capabilities: { kinds: ['text', 'photo', 'video', 'reel'] },
    createPublisher(channel: Channel) {
      const { author, accessToken } = readLinkedInCredentials(channel);
      const client = new LinkedInClient(options.fetch ?? globalThis.fetch, accessToken);
      return new LinkedInPublisher(client, author, new LinkedInMediaUploader(client, author, openFile, poll));
    },
  };
}

export const linkedInPlatform = createLinkedInPlatform();
