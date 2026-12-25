import { homedir } from 'node:os';
import { join } from 'node:path';

export interface AppConfig {
  readonly channelsFile: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const home = env.SOCIAL_PUBLISHER_HOME ?? join(homedir(), '.social-publisher');
  return { channelsFile: join(home, 'channels.json') };
}
