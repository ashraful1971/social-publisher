import type { Channel } from '../../core/index.js';

export interface ChannelStore {
  list(): Promise<Channel[]>;
}

export class InMemoryChannelStore implements ChannelStore {
  constructor(private readonly channels: readonly Channel[]) {}

  list(): Promise<Channel[]> {
    return Promise.resolve([...this.channels]);
  }
}
