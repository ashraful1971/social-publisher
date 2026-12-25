// Library entry point: use the publishing core from another project without the CLI.
export * from './core/index.js';
export { checkChannels, InMemoryChannelStore, JsonFileChannelStore } from './features/channels/index.js';
export type { ChannelStore, CheckOutcome } from './features/channels/index.js';
export { MissingMediaError, publishPost, UnknownChannelError } from './features/publishing/index.js';
export type { PublishOutcome, PublishPostDeps } from './features/publishing/index.js';
export { installedPlatforms } from './platforms/index.js';
