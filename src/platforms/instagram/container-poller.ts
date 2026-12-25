import type { GraphClient } from '../meta/graph-client.js';
import { GraphHost } from '../meta/graph-client.js';

export interface PollOptions {
  readonly intervalMs: number;
  readonly timeoutMs: number;
  readonly sleep: (ms: number) => Promise<void>;
}

export const DEFAULT_POLL_OPTIONS: PollOptions = {
  intervalMs: 5_000,
  timeoutMs: 5 * 60_000,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

interface StatusResponse {
  status_code?: string;
  status?: string;
}

/** Waits until Instagram has processed a media container and it can be published. */
export async function waitUntilReady(graph: GraphClient, containerId: string, options: PollOptions): Promise<void> {
  for (let waited = 0; waited <= options.timeoutMs; waited += options.intervalMs) {
    const { status_code: statusCode, status } = await graph.get<StatusResponse>(GraphHost.api, containerId, {
      fields: 'status_code,status',
    });
    if (statusCode === 'FINISHED') {
      return;
    }
    if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
      throw graph.error(`media processing ${statusCode.toLowerCase()}${status ? `: ${status}` : ''}.`);
    }
    await options.sleep(options.intervalMs);
  }
  throw graph.error('media processing did not finish in time.');
}
