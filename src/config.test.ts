import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

describe('loadConfig', () => {
  it('keeps channels in the data folder of the project by default', () => {
    const expected = fileURLToPath(new URL('../data/channels.json', import.meta.url));

    expect(loadConfig({}).channelsFile).toBe(expected);
  });

  it('uses SOCIAL_PUBLISHER_HOME when set', () => {
    expect(loadConfig({ SOCIAL_PUBLISHER_HOME: '/srv/social' }).channelsFile).toBe('/srv/social/channels.json');
  });
});
