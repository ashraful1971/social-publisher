// Library entry point: use the publishing core from another project without the CLI.
export * from './core/index.js';
export { InMemoryChannelStore, JsonFileChannelStore } from './features/channels/index.js';
export type { ChannelStore } from './features/channels/index.js';
export { publishPost, UnknownChannelError } from './features/publishing/index.js';
export type { PublishOutcome, PublishPostDeps } from './features/publishing/index.js';
export { installedPlatforms } from './platforms/index.js';
