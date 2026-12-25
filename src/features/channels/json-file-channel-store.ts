import { readFile } from 'node:fs/promises';
import type { Channel } from '../../core/index.js';
import type { ChannelStore } from './channel-store.js';

interface ChannelsFile {
  channels: Channel[];
}

/** Reads channels from a JSON file: `{ "channels": [{ "id", "platform", "name", "credentials" }] }`. */
export class JsonFileChannelStore implements ChannelStore {
  constructor(private readonly filePath: string) {}

  async list(): Promise<Channel[]> {
    const content = await this.readOrNull();
    if (content === null) {
      return [];
    }
    return parseChannelsFile(content, this.filePath).channels;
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
  return { channels: data.channels.map((channel) => ({ ...channel, credentials: channel.credentials ?? {} })) };
}
