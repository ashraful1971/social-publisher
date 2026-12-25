import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Channel, Credentials } from '../../core/index.js';
import type { ChannelStore } from './channel-store.js';
import { withChannel, withCredentials } from './channel-store.js';

interface ChannelsFile {
  channels: Channel[];
}

const OWNER_ONLY = 0o600;

/**
 * Keeps channels in a JSON file: `{ "channels": [{ "id", "platform", "name", "credentials", "settings" }] }`.
 * Writes happen one at a time and replace the file atomically, readable by its owner only.
 */
export class JsonFileChannelStore implements ChannelStore {
  private writes: Promise<unknown> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  async list(): Promise<Channel[]> {
    return (await this.read()).channels;
  }

  saveCredentials(channelId: string, credentials: Credentials): Promise<void> {
    return this.update((channels) => withCredentials(channels, channelId, credentials));
  }

  saveChannel(channel: Channel): Promise<void> {
    return this.update((channels) => withChannel(channels, channel));
  }

  /** Read-modify-write, one at a time, so parallel saves never overwrite each other. */
  private update(change: (channels: Channel[]) => Channel[]): Promise<void> {
    const write = this.writes.then(async () => {
      const file = await this.read();
      await this.write({ ...file, channels: change(file.channels) });
    });
    this.writes = write.catch(() => undefined);
    return write;
  }

  private async read(): Promise<ChannelsFile> {
    const content = await this.readOrNull();
    return content === null ? { channels: [] } : parseChannelsFile(content, this.filePath);
  }

  private async write(file: ChannelsFile): Promise<void> {
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    await mkdir(dirname(this.filePath), { recursive: true, mode: 0o700 });
    await writeFile(tempPath, `${JSON.stringify(file, null, 2)}\n`, { mode: OWNER_ONLY });
    await rename(tempPath, this.filePath);
  }

  private async readOrNull(): Promise<string | null> {
    try {
      return await readFile(this.filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }
}

function parseChannelsFile(content: string, filePath: string): ChannelsFile {
  const data = JSON.parse(content) as Partial<ChannelsFile>;
  if (!Array.isArray(data.channels)) {
    throw new Error(`${filePath} must contain a "channels" list.`);
  }
  data.channels.forEach((channel, index) => {
    if (!channel.id || !channel.platform || !channel.name) {
      throw new Error(`${filePath}: channel ${index + 1} needs an id, platform and name.`);
    }
  });
  return {
    ...data,
    channels: data.channels.map((channel) => ({ ...channel, credentials: channel.credentials ?? {} })),
  };
}
