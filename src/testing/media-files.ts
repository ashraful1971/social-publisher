import type { MediaFiles } from '../features/publishing/index.js';

/** Media files that always exist, for tests with made-up paths. */
export const allMediaPresent: MediaFiles = { missing: () => Promise.resolve([]) };
