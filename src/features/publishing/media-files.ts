import { stat } from 'node:fs/promises';

/** Finds media files that cannot be read before anything is published. */
export interface MediaFiles {
  /** Returns the local paths that do not exist or are not files. Public URLs are skipped. */
  missing(paths: readonly string[]): Promise<string[]>;
}

export class MissingMediaError extends Error {
  override readonly name = 'MissingMediaError';

  constructor(paths: readonly string[]) {
    super(`Media file not found: ${paths.join(', ')}. Nothing was published.`);
  }
}

export const localMediaFiles: MediaFiles = {
  async missing(paths) {
    const checks = await Promise.all(paths.map(async (path) => ((await isReadableFile(path)) ? null : path)));
    return checks.filter((path): path is string => path !== null);
  },
};

async function isReadableFile(path: string): Promise<boolean> {
  if (/^https:\/\//i.test(path)) {
    return true;
  }
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}
