import type { Channel, Platform } from '../../core/index.js';
import { readFacebookCredentials } from './credentials.js';
import type { OpenFile } from './facebook-publisher.js';
import { FacebookPublisher } from './facebook-publisher.js';
import { GraphClient } from '../meta/graph-client.js';

export interface FacebookPlatformOptions {
  readonly fetch?: typeof fetch;
  readonly openFile?: OpenFile;
}

/** Facebook Page. Channel credentials: `pageId` and a Page `accessToken`. */
export function createFacebookPlatform(options: FacebookPlatformOptions = {}): Platform {
  return {
    id: 'facebook',
    capabilities: { kinds: ['text', 'photo', 'video', 'reel'] },
    createPublisher(channel: Channel) {
      const { pageId, accessToken } = readFacebookCredentials(channel);
      const graph = new GraphClient(options.fetch ?? globalThis.fetch, accessToken, 'Facebook');
      return new FacebookPublisher(graph, pageId, options.openFile);
    },
  };
}

export const facebookPlatform = createFacebookPlatform();
