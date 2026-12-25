import type { Channel, PlatformRegistry, Post } from '../../core/index.js';
import { supports } from '../../core/index.js';
import type { ChannelStore } from '../channels/index.js';
import { publisherContext, selectChannels } from '../channels/index.js';
import type { MediaFiles } from './media-files.js';
import { localMediaFiles, MissingMediaError } from './media-files.js';

export type PublishOutcome =
  | { readonly channel: Channel; readonly status: 'published'; readonly url?: string }
  | { readonly channel: Channel; readonly status: 'skipped' | 'failed'; readonly reason: string };

export interface PublishPostDeps {
  readonly channels: ChannelStore;
  readonly platforms: PlatformRegistry;
  /** Defaults to checking the local file system. */
  readonly mediaFiles?: MediaFiles;
}

/**
 * Publishes one post to the given channels, or to every connected channel when none are given.
 * Media files are checked first; then channels are published in parallel, and one channel failing
 * never stops the others.
 */
export async function publishPost(
  post: Post,
  channelIds: readonly string[],
  deps: PublishPostDeps,
): Promise<PublishOutcome[]> {
  const targets = selectChannels(await deps.channels.list(), channelIds);
  const missing = await (deps.mediaFiles ?? localMediaFiles).missing(post.mediaPaths);
  if (missing.length > 0) {
    throw new MissingMediaError(missing);
  }
  return Promise.all(targets.map((channel) => publishToChannel(post, channel, deps)));
}

async function publishToChannel(post: Post, channel: Channel, deps: PublishPostDeps): Promise<PublishOutcome> {
  const platform = deps.platforms.find(channel.platform);
  if (!platform) {
    return { channel, status: 'failed', reason: `Platform "${channel.platform}" is not installed.` };
  }
  if (!supports(platform, post.kind)) {
    return { channel, status: 'skipped', reason: `${platform.id} does not support ${post.kind} posts.` };
  }
  try {
    const receipt = await platform.createPublisher(channel, publisherContext(channel, deps.channels)).publish(post);
    return receipt.url ? { channel, status: 'published', url: receipt.url } : { channel, status: 'published' };
  } catch (error) {
    return { channel, status: 'failed', reason: error instanceof Error ? error.message : String(error) };
  }
}
