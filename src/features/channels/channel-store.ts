import type { Channel, Credentials, PublisherContext } from '../../core/index.js';

export interface ChannelStore {
  list(): Promise<Channel[]>;
  /** Replaces the given credential keys of one channel, keeping the rest. */
  saveCredentials(channelId: string, credentials: Credentials): Promise<void>;
}

export class UnknownChannelIdError extends Error {
  override readonly name = 'UnknownChannelIdError';

  constructor(channelId: string) {
    super(`Unknown channel: ${channelId}`);
  }
}

export class InMemoryChannelStore implements ChannelStore {
  private channels: Channel[];

  constructor(channels: readonly Channel[]) {
    this.channels = [...channels];
  }

  list(): Promise<Channel[]> {
    return Promise.resolve([...this.channels]);
  }

  saveCredentials(channelId: string, credentials: Credentials): Promise<void> {
    this.channels = withCredentials(this.channels, channelId, credentials);
    return Promise.resolve();
  }
}

/** The channels with one channel's credentials merged with the given ones. */
export function withCredentials(channels: readonly Channel[], channelId: string, credentials: Credentials): Channel[] {
  if (!channels.some((channel) => channel.id === channelId)) {
    throw new UnknownChannelIdError(channelId);
  }
  return channels.map((channel) =>
    channel.id === channelId ? { ...channel, credentials: { ...channel.credentials, ...credentials } } : channel,
  );
}

/** The context a publisher gets: renewed credentials are saved to the store. */
export function publisherContext(channel: Channel, store: ChannelStore): PublisherContext {
  return { saveCredentials: (credentials) => store.saveCredentials(channel.id, credentials) };
}
