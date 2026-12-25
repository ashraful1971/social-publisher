import type { Channel, PlatformRegistry } from '../../core/index.js';
import type { ChannelStore } from './channel-store.js';
import { publisherContext } from './channel-store.js';
import { selectChannels } from './select-channels.js';

export type CheckOutcome =
  | { readonly channel: Channel; readonly status: 'ok'; readonly account: string }
  | { readonly channel: Channel; readonly status: 'failed' | 'unchecked'; readonly reason: string };

export interface CheckChannelsDeps {
  readonly channels: ChannelStore;
  readonly platforms: PlatformRegistry;
}

/** Checks the credentials of the given channels (all when none are given) without posting. */
export async function checkChannels(channelIds: readonly string[], deps: CheckChannelsDeps): Promise<CheckOutcome[]> {
  const targets = selectChannels(await deps.channels.list(), channelIds);
  return Promise.all(targets.map((channel) => checkChannel(channel, deps)));
}

async function checkChannel(channel: Channel, deps: CheckChannelsDeps): Promise<CheckOutcome> {
  const platform = deps.platforms.find(channel.platform);
  if (!platform) {
    return { channel, status: 'failed', reason: `Platform "${channel.platform}" is not installed.` };
  }
  try {
    const publisher = platform.createPublisher(channel, publisherContext(channel, deps.channels));
    if (!publisher.verify) {
      return { channel, status: 'unchecked', reason: `${platform.id} cannot check credentials without posting.` };
    }
    return { channel, status: 'ok', account: await publisher.verify() };
  } catch (error) {
    return { channel, status: 'failed', reason: error instanceof Error ? error.message : String(error) };
  }
}
