import type { GraphClient } from '../meta/graph-client.js';
import { GraphHost } from '../meta/graph-client.js';
import type { PollOptions } from '../shared/polling.js';
import { pollUntil } from '../shared/polling.js';

interface StatusResponse {
  status_code?: string;
  status?: string;
}

/** Waits until Instagram has processed a media container and it can be published. */
export async function waitUntilReady(graph: GraphClient, containerId: string, options: PollOptions): Promise<void> {
  const ready = await pollUntil(async () => {
    const { status_code: statusCode, status } = await graph.get<StatusResponse>(GraphHost.api, containerId, {
      fields: 'status_code,status',
    });
    if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
      throw graph.error(`media processing ${statusCode.toLowerCase()}${status ? `: ${status}` : ''}.`);
    }
    return statusCode === 'FINISHED';
  }, options);
  if (!ready) {
    throw graph.error('media processing did not finish in time.');
  }
}
