import type { Channel, Credentials } from './channel.js';
import type { Post, PostKind } from './post.js';

export interface PlatformCapabilities {
  readonly kinds: readonly PostKind[];
}

export interface PublishReceipt {
  readonly remoteId: string;
  readonly url?: string;
}

/** Publishes posts to one channel. */
export interface Publisher {
  publish(post: Post): Promise<PublishReceipt>;
  /** Checks the credentials without posting and describes the account, e.g. `Page "My Page"`. */
  verify?(): Promise<string>;
}

/** What a publisher may ask of the app while publishing. */
export interface PublisherContext {
  /** Saves renewed credentials, such as a rotated refresh token; only the given keys change. */
  saveCredentials(credentials: Credentials): Promise<void>;
}

/** A social network. Each one lives in its own folder under src/platforms. */
export interface Platform {
  readonly id: string;
  readonly capabilities: PlatformCapabilities;
  createPublisher(channel: Channel, context: PublisherContext): Publisher;
}

export function supports(platform: Platform, kind: PostKind): boolean {
  return platform.capabilities.kinds.includes(kind);
}
