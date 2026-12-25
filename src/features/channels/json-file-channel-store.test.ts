import { mkdtemp, writeFile } from 'node:fs/promises';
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
