import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface AppConfig {
  readonly channelsFile: string;
}

/** One level above both `src/` and `dist/`, so it is the same folder from source and from the build. */
const PROJECT_DATA_DIR = fileURLToPath(new URL('../data', import.meta.url));

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const home = env.SOCIAL_PUBLISHER_HOME ?? PROJECT_DATA_DIR;
  return { channelsFile: join(home, 'channels.json') };
}
