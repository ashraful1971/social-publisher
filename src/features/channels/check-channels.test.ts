import { describe, expect, it } from 'vitest';
import type { Platform } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { channel, FakePlatform } from '../../testing/fake-platform.js';
import { InMemoryChannelStore } from './channel-store.js';
import { checkChannels } from './check-channels.js';

function platform(id: string, verify?: () => Promise<string>): Platform {
  return {
    id,
    capabilities: { kinds: ['text'] },
    createPublisher: () => ({ publish: () => Promise.resolve({ remoteId: '1' }), ...(verify && { verify }) }),
  };
}

describe('checkChannels', () => {
  it('reports ok, failed and unchecked channels without stopping at a failure', async () => {
    const deps = {
      channels: new InMemoryChannelStore([channel('fb', 'facebook'), channel('li', 'linkedin'), channel('x', 'fake'), channel('m', 'mastodon')]),
      platforms: new PlatformRegistry([
        platform('facebook', () => Promise.resolve('Page "Mine"')),
        platform('linkedin', () => Promise.reject(new Error('LinkedIn: Invalid access token (HTTP 401)'))),
        new FakePlatform('fake'),
      ]),
    };

    const outcomes = await checkChannels([], deps);

    expect(outcomes.map(({ channel: { id }, status, ...rest }) => [id, status, Object.values(rest)[0]])).toEqual([
      ['fb', 'ok', 'Page "Mine"'],
      ['li', 'failed', 'LinkedIn: Invalid access token (HTTP 401)'],
      ['x', 'unchecked', 'fake cannot check credentials without posting.'],
      ['m', 'failed', 'Platform "mastodon" is not installed.'],
    ]);
  });

  it('checks only the given channels', async () => {
    const deps = {
      channels: new InMemoryChannelStore([channel('fb', 'facebook'), channel('li', 'linkedin')]),
      platforms: new PlatformRegistry([platform('facebook', () => Promise.resolve('ok')), platform('linkedin', () => Promise.resolve('ok'))]),
    };

    expect((await checkChannels(['li'], deps)).map((outcome) => outcome.channel.id)).toEqual(['li']);
  });

  it('reports missing credentials as a failure', async () => {
    const broken: Platform = {
      ...platform('facebook'),
      createPublisher: () => {
        throw new Error('Facebook channel "fb" is missing credentials: pageId.');
      },
    };
    const deps = { channels: new InMemoryChannelStore([channel('fb', 'facebook')]), platforms: new PlatformRegistry([broken]) };

    expect(await checkChannels([], deps)).toMatchObject([{ status: 'failed', reason: 'Facebook channel "fb" is missing credentials: pageId.' }]);
  });
});
