import { openAsBlob } from 'node:fs';
import type { Channel, Platform, PublisherContext } from '../../core/index.js';
import type { PollOptions } from '../shared/polling.js';
import { DEFAULT_POLL_OPTIONS } from '../shared/polling.js';
import type { ChunkRules } from './chunk-plan.js';
import { TIKTOK_CHUNK_RULES } from './chunk-plan.js';
import { readTikTokCredentials } from './credentials.js';
import { TikTokClient } from './tiktok-client.js';
import { createTikTokConnector } from './tiktok-connector.js';
import type { OpenFile } from './tiktok-publisher.js';
import { TikTokPublisher } from './tiktok-publisher.js';

export interface TikTokPlatformOptions {
  readonly fetch?: typeof fetch;
  readonly openFile?: OpenFile;
  readonly poll?: Partial<PollOptions>;
  readonly chunkRules?: ChunkRules;
}

/**
 * TikTok account, video posts via Direct Post.
 * Credentials: `clientKey`, `clientSecret`, `refreshToken` (renewed on every post).
 * Settings: optional `privacyLevel` (use `SELF_ONLY` until the app passes TikTok's audit).
 */
export function createTikTokPlatform(options: TikTokPlatformOptions = {}): Platform {
  const poll = { ...DEFAULT_POLL_OPTIONS, ...options.poll };
  const fetchFn = options.fetch ?? globalThis.fetch;
  return {
    id: 'tiktok',
    connector: createTikTokConnector(fetchFn),
    capabilities: { kinds: ['video', 'reel'] },
    createPublisher(channel: Channel, context: PublisherContext) {
      const credentials = readTikTokCredentials(channel);
      return new TikTokPublisher({
        client: new TikTokClient(fetchFn, [credentials.clientSecret, credentials.refreshToken]),
        credentials,
        context,
        privacyLevel: channel.settings?.privacyLevel,
        openFile: options.openFile ?? ((path) => openAsBlob(path)),
        poll,
        chunkRules: options.chunkRules ?? TIKTOK_CHUNK_RULES,
      });
    },
  };
}

export const tikTokPlatform = createTikTokPlatform();
