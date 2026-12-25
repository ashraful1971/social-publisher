import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PlatformRegistry } from '../../core/index.js';
import type { Channel, Post, PublisherContext } from '../../core/index.js';
import { channel, FakePlatform } from '../../testing/fake-platform.js';
import { InMemoryChannelStore } from '../channels/index.js';
import { localMediaFiles } from './media-files.js';
import { UnknownChannelError } from '../channels/index.js';
import { publishPost } from './publish-post.js';

const textPost: Post = { kind: 'text', text: 'Hello', mediaPaths: [] };

function setup(platforms: FakePlatform[], channels = [channel('fb', 'facebook'), channel('li', 'linkedin')]) {
  return { channels: new InMemoryChannelStore(channels), platforms: new PlatformRegistry(platforms) };
}

describe('publishPost', () => {
  it('publishes to every connected channel when none are given', async () => {
    const facebook = new FakePlatform('facebook');
    const linkedin = new FakePlatform('linkedin');

    const outcomes = await publishPost(textPost, [], setup([facebook, linkedin]));

    expect(outcomes.map((outcome) => [outcome.channel.id, outcome.status])).toEqual([
      ['fb', 'published'],
      ['li', 'published'],
    ]);
    expect(facebook.published).toHaveLength(1);
    expect(linkedin.published).toHaveLength(1);
  });

  it('publishes only to the given channels', async () => {
    const facebook = new FakePlatform('facebook');
    const linkedin = new FakePlatform('linkedin');

    const outcomes = await publishPost(textPost, ['li'], setup([facebook, linkedin]));

    expect(outcomes.map((outcome) => outcome.channel.id)).toEqual(['li']);
    expect(facebook.published).toHaveLength(0);
  });

  it('throws before publishing anything when a channel id is unknown', async () => {
    const facebook = new FakePlatform('facebook');

    await expect(publishPost(textPost, ['fb', 'nope'], setup([facebook]))).rejects.toThrow(UnknownChannelError);
    expect(facebook.published).toHaveLength(0);
  });

  it('skips channels whose platform does not support the post kind', async () => {
    const outcomes = await publishPost(textPost, [], setup([new FakePlatform('facebook'), new FakePlatform('linkedin', ['video'])]));

    expect(outcomes[1]).toMatchObject({ status: 'skipped', reason: 'linkedin does not support text posts.' });
  });

  it('keeps publishing to other channels when one fails', async () => {
    const outcomes = await publishPost(
      textPost,
      [],
      setup([new FakePlatform('facebook', undefined, 'token expired'), new FakePlatform('linkedin')]),
    );

    expect(outcomes[0]).toMatchObject({ status: 'failed', reason: 'token expired' });
    expect(outcomes[1]).toMatchObject({ status: 'published' });
  });

  it('fails a channel whose platform is not installed', async () => {
    const outcomes = await publishPost(textPost, ['li'], setup([new FakePlatform('facebook')]));

    expect(outcomes[0]).toMatchObject({ status: 'failed', reason: 'Platform "linkedin" is not installed.' });
  });

  it('lets a platform save renewed credentials for its channel', async () => {
    const store = new InMemoryChannelStore([channel('tt', 'tiktok')]);
    const tiktok = {
      id: 'tiktok',
      capabilities: { kinds: ['text'] as const },
      createPublisher: (_channel: Channel, context: PublisherContext) => ({
        publish: async () => {
          await context.saveCredentials({ refreshToken: 'rotated' });
          return { remoteId: '1' };
        },
      }),
    };

    await publishPost(textPost, [], { channels: store, platforms: new PlatformRegistry([tiktok]) });

    expect((await store.list())[0]?.credentials).toEqual({ refreshToken: 'rotated' });
  });

  it('publishes nothing when a media file is missing', async () => {
    const facebook = new FakePlatform('facebook');
    const deps = { ...setup([facebook]), mediaFiles: { missing: (paths: readonly string[]) => Promise.resolve([...paths]) } };

    await expect(publishPost({ kind: 'video', mediaPaths: ['./gone.mp4'] }, [], deps)).rejects.toThrow(
      'Media file not found: ./gone.mp4. Nothing was published.',
    );
    expect(facebook.published).toHaveLength(0);
  });
});

describe('localMediaFiles', () => {
  it('reports missing files and directories, and skips https URLs', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'media-'));
    const file = join(dir, 'a.jpg');
    await writeFile(file, 'x');

    expect(await localMediaFiles.missing([file, join(dir, 'missing.jpg'), dir, 'https://cdn.test/b.jpg'])).toEqual([
      join(dir, 'missing.jpg'),
      dir,
    ]);
  });
});
