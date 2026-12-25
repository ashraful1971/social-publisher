import type { Channel, Platform } from '../../core/index.js';
import { GraphClient } from '../meta/graph-client.js';
import type { PollOptions } from './container-poller.js';
import { DEFAULT_POLL_OPTIONS } from './container-poller.js';
import { readInstagramCredentials } from './credentials.js';
import type { OpenFile } from './instagram-publisher.js';
import { InstagramPublisher } from './instagram-publisher.js';

export interface InstagramPlatformOptions {
  readonly fetch?: typeof fetch;
  readonly openFile?: OpenFile;
  readonly poll?: Partial<PollOptions>;
}

/**
 * Instagram professional (creator or business) account linked to a Facebook Page.
 * Channel credentials: `igUserId` and the Page `accessToken`.
 */
export function createInstagramPlatform(options: InstagramPlatformOptions = {}): Platform {
  const poll = { ...DEFAULT_POLL_OPTIONS, ...options.poll };
  return {
    id: 'instagram',
    capabilities: { kinds: ['photo', 'video', 'reel'] },
    createPublisher(channel: Channel) {
      const { igUserId, accessToken } = readInstagramCredentials(channel);
      const graph = new GraphClient(options.fetch ?? globalThis.fetch, accessToken, 'Instagram');
      return new InstagramPublisher(graph, igUserId, poll, options.openFile);
    },
  };
}

export const instagramPlatform = createInstagramPlatform();
