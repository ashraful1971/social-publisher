export type { Channel, Credentials } from './channel.js';
export type { AccountConnector, Platform, PlatformCapabilities, Publisher, PublisherContext, PublishReceipt } from './platform.js';
export { supports } from './platform.js';
export { PlatformRegistry } from './platform-registry.js';
export type { Post, PostKind } from './post.js';
export { createPost, InvalidPostError } from './post.js';
