import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JsonFileChannelStore } from './json-file-channel-store.js';

async function tempFile(content: string): Promise<string> {
  const path = join(await mkdtemp(join(tmpdir(), 'channels-')), 'channels.json');
  await writeFile(path, content);
  return path;
}

describe('JsonFileChannelStore', () => {
  it('returns no channels when the file does not exist', async () => {
    const store = new JsonFileChannelStore(join(tmpdir(), 'missing', 'channels.json'));
    expect(await store.list()).toEqual([]);
  });

  it('reads channels and defaults missing credentials to empty', async () => {
    const path = await tempFile(JSON.stringify({ channels: [{ id: 'fb', platform: 'facebook', name: 'My Page' }] }));
    expect(await new JsonFileChannelStore(path).list()).toEqual([
      { id: 'fb', platform: 'facebook', name: 'My Page', credentials: {} },
    ]);
  });

  it('rejects a channel without an id', async () => {
    const path = await tempFile(JSON.stringify({ channels: [{ platform: 'facebook', name: 'My Page' }] }));
    await expect(new JsonFileChannelStore(path).list()).rejects.toThrow('channel 1 needs an id');
  });
});

describe('JsonFileChannelStore.saveCredentials', () => {
  const twoChannels = {
    channels: [
      { id: 'tt', platform: 'tiktok', name: 'TT', credentials: { refreshToken: 'old', clientKey: 'k' }, settings: { privacyLevel: 'SELF_ONLY' } },
      { id: 'fb', platform: 'facebook', name: 'FB', credentials: { accessToken: 'a' } },
    ],
  };

  it('replaces only the given keys and keeps everything else', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));
    const store = new JsonFileChannelStore(path);

    await store.saveCredentials('tt', { refreshToken: 'new' });

    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({
      channels: [
        { ...twoChannels.channels[0], credentials: { refreshToken: 'new', clientKey: 'k' } },
        twoChannels.channels[1],
      ],
    });
  });

  it('keeps both changes when two channels save at the same time', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));
    const store = new JsonFileChannelStore(path);

    await Promise.all([store.saveCredentials('tt', { refreshToken: 'new' }), store.saveCredentials('fb', { accessToken: 'b' })]);

    const channels = await new JsonFileChannelStore(path).list();
    expect(channels.map((channel) => channel.credentials)).toEqual([
      { refreshToken: 'new', clientKey: 'k' },
      { accessToken: 'b' },
    ]);
  });

  it('writes the file readable by its owner only', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));

    await new JsonFileChannelStore(path).saveCredentials('fb', { accessToken: 'b' });

    expect((await stat(path)).mode & 0o777).toBe(0o600);
  });

  it('leaves the previous file intact when the write fails', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));
    await mkdir(`${path}.${process.pid}.tmp`); // a directory where the temp file should go makes the write fail

    await expect(new JsonFileChannelStore(path).saveCredentials('fb', { accessToken: 'b' })).rejects.toThrow();
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(twoChannels);
  });

  it('rejects an unknown channel', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));
    await expect(new JsonFileChannelStore(path).saveCredentials('nope', {})).rejects.toThrow('Unknown channel: nope');
  });

  it('reads settings', async () => {
    const path = await tempFile(JSON.stringify(twoChannels));
    expect((await new JsonFileChannelStore(path).list())[0]?.settings).toEqual({ privacyLevel: 'SELF_ONLY' });
  });
});

describe('JsonFileChannelStore.saveChannel', () => {
  it('creates the folder and file for the first channel, owner-only', async () => {
    const path = join(await mkdtemp(join(tmpdir(), 'channels-')), 'new-home', 'channels.json');
    const channel = { id: 'yt', platform: 'youtube', name: 'Mine', credentials: { refreshToken: 'r' } };

    await new JsonFileChannelStore(path).saveChannel(channel);

    expect(await new JsonFileChannelStore(path).list()).toEqual([channel]);
    expect((await stat(path)).mode & 0o777).toBe(0o600);
  });
});
