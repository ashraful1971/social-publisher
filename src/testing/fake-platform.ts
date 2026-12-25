import type { Channel, Platform, PostKind, Post } from '../core/index.js';

/** A platform for tests: records what it published, or fails when told to. */
export class FakePlatform implements Platform {
  readonly published: { channel: Channel; post: Post }[] = [];

  constructor(
    readonly id: string,
    kinds: readonly PostKind[] = ['text', 'photo', 'video', 'reel'],
    private readonly failWith?: string,
  ) {
    this.capabilities = { kinds };
  }

  readonly capabilities;

  createPublisher(channel: Channel) {
    return {
      publish: (post: Post) => {
        if (this.failWith) {
          return Promise.reject(new Error(this.failWith));
        }
        this.published.push({ channel, post });
        return Promise.resolve({ remoteId: `${channel.id}-1`, url: `https://${this.id}.test/${channel.id}/1` });
      },
    };
  }
}

export function channel(id: string, platform: string): Channel {
  return { id, platform, name: id, credentials: {} };
}
