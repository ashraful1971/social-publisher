import type { Credentials, PublisherContext } from '../core/index.js';

/** A publisher context that records saved credentials. */
export function recordingContext(): PublisherContext & { saved: Credentials[] } {
  const saved: Credentials[] = [];
  return {
    saved,
    saveCredentials: (credentials) => {
      saved.push(credentials);
      return Promise.resolve();
    },
  };
}
