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

/** Connects an account by OAuth login: the owner opens a link, approves, and the code becomes credentials. */
export interface AccountConnector {
  /** Shown before the login: which app to create and which redirect URI to register. */
  readonly setupHint: string;
  /** Used when the owner gives none; without it a redirect URI is required. */
  readonly defaultRedirectUri?: string;
  authorizationUrl(input: { clientId: string; redirectUri: string; state: string }): string;
  /** Exchanges the code for the channel's credentials. */
  exchangeCode(input: { clientId: string; clientSecret: string; redirectUri: string; code: string }): Promise<Credentials>;
}

/** A social network. Each one lives in its own folder under src/platforms. */
export interface Platform {
  readonly id: string;
  readonly capabilities: PlatformCapabilities;
  createPublisher(channel: Channel, context: PublisherContext): Publisher;
  /** Present when the platform supports connecting an account by OAuth login. */
  readonly connector?: AccountConnector;
}

export function supports(platform: Platform, kind: PostKind): boolean {
  return platform.capabilities.kinds.includes(kind);
}
