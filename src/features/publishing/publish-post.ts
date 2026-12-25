import type { Channel, PlatformRegistry, Post, PublisherContext } from '../../core/index.js';
import { supports } from '../../core/index.js';
import type { ChannelStore } from '../channels/index.js';

export type PublishOutcome =
  | { readonly channel: Channel; readonly status: 'published'; readonly url?: string }
  | { readonly channel: Channel; readonly status: 'skipped' | 'failed'; readonly reason: string };

export interface PublishPostDeps {
  readonly channels: ChannelStore;
  readonly platforms: PlatformRegistry;
}

export class UnknownChannelError extends Error {
  override readonly name = 'UnknownChannelError';
}

/**
 * Publishes one post to the given channels, or to every connected channel when none are given.
 * Channels are published in parallel; one channel failing never stops the others.
 */
export async function publishPost(
  post: Post,
  channelIds: readonly string[],
  deps: PublishPostDeps,
): Promise<PublishOutcome[]> {
  const targets = selectChannels(await deps.channels.list(), channelIds);
  return Promise.all(targets.map((channel) => publishToChannel(post, channel, deps)));
}

function selectChannels(channels: readonly Channel[], channelIds: readonly string[]): Channel[] {
  if (channelIds.length === 0) {
    return [...channels];
  }
  const unknownIds = channelIds.filter((id) => !channels.some((channel) => channel.id === id));
  if (unknownIds.length > 0) {
    throw new UnknownChannelError(`Unknown channel: ${unknownIds.join(', ')}`);
  }
  return channels.filter((channel) => channelIds.includes(channel.id));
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
    const context: PublisherContext = {
      saveCredentials: (credentials) => deps.channels.saveCredentials(channel.id, credentials),
    };
    const receipt = await platform.createPublisher(channel, context).publish(post);
    return receipt.url ? { channel, status: 'published', url: receipt.url } : { channel, status: 'published' };
  } catch (error) {
    return { channel, status: 'failed', reason: error instanceof Error ? error.message : String(error) };
  }
}
