import type { Platform } from '../core/index.js';

/**
 * The installed platforms. Each one lives in its own folder (src/platforms/<name>/) and
 * exports a Platform; add it to this list to make it available.
 */
export const installedPlatforms: readonly Platform[] = [];
