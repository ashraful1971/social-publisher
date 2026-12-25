import type { Platform } from '../core/index.js';
import { facebookPlatform } from './facebook/index.js';
import { instagramPlatform } from './instagram/index.js';
import { linkedInPlatform } from './linkedin/index.js';
import { tikTokPlatform } from './tiktok/index.js';
import { youTubePlatform } from './youtube/index.js';

/**
 * The installed platforms. Each one lives in its own folder (src/platforms/<name>/) and
 * exports a Platform; add it to this list to make it available.
 */
export const installedPlatforms: readonly Platform[] = [
  facebookPlatform,
  instagramPlatform,
  linkedInPlatform,
  tikTokPlatform,
  youTubePlatform,
];
