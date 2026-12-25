import type { Channel } from '../../core/index.js';

export class UnknownChannelError extends Error {
  override readonly name = 'UnknownChannelError';
}

/** The channels with the given ids, or all channels when no ids are given. */
export function selectChannels(channels: readonly Channel[], channelIds: readonly string[]): Channel[] {
  if (channelIds.length === 0) {
    return [...channels];
  }
  const unknownIds = channelIds.filter((id) => !channels.some((channel) => channel.id === id));
  if (unknownIds.length > 0) {
    throw new UnknownChannelError(`Unknown channel: ${unknownIds.join(', ')}`);
  }
  return channels.filter((channel) => channelIds.includes(channel.id));
}
