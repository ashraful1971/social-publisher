import { redactSecrets } from '../shared/redact.js';
export const GRAPH_API_VERSION = 'v27.0';

export const GraphHost = {
  api: 'https://graph.facebook.com',
  video: 'https://graph-video.facebook.com',
} as const;

export type FormFields = Record<string, string | { file: Blob; name: string }>;

export class MetaApiError extends Error {
  override readonly name = 'MetaApiError';
}

interface GraphErrorBody {
  error?: { message?: string; code?: number };
}

/**
 * Minimal client for Meta's Graph API, shared by the Facebook and Instagram platforms.
 * The access token goes in the body or a header, never the URL.
 */
export class GraphClient {
  constructor(
    private readonly fetchFn: typeof fetch,
    private readonly accessToken: string,
    /** Prefix for error messages, e.g. "Facebook". */
    readonly label: string,
  ) {}

  async get<T>(host: string, path: string, query: Record<string, string> = {}): Promise<T> {
    const search = new URLSearchParams(query).toString();
    const url = `${host}/${GRAPH_API_VERSION}/${path}${search ? `?${search}` : ''}`;
    return this.send<T>(url, { method: 'GET', headers: { Authorization: `OAuth ${this.accessToken}` } });
  }

  async post<T>(host: string, path: string, fields: FormFields): Promise<T> {
    const form = new FormData();
    form.append('access_token', this.accessToken);
    Object.entries(fields).forEach(([key, value]) =>
      typeof value === 'string' ? form.append(key, value) : form.append(key, value.file, value.name),
    );
    return this.send<T>(`${host}/${GRAPH_API_VERSION}/${path}`, { method: 'POST', body: form });
  }

  /** Sends a file as the raw request body, as Meta's resumable upload host expects. */
  async uploadBinary<T>(url: string, file: Blob): Promise<T> {
    return this.send<T>(url, {
      method: 'POST',
      headers: { Authorization: `OAuth ${this.accessToken}`, offset: '0', file_size: String(file.size) },
      body: file,
    });
  }

  /** An error for this platform, with the token removed. */
  error(message: string): MetaApiError {
    return new MetaApiError(`${this.label}: ${redactSecrets(message, [this.accessToken])}`);
  }

  private async send<T>(url: string, init: RequestInit): Promise<T> {
    const response = await this.fetchFn(url, init);
    const body = (await response.json().catch(() => ({}))) as T & GraphErrorBody;
    if (!response.ok || body.error) {
      throw this.error(describeError(body, response.status));
    }
    return body;
  }
}

function describeError(body: GraphErrorBody, status: number): string {
  const message = body.error?.message ?? `HTTP ${status}`;
  const code = body.error?.code;
  return code === undefined ? message : `${message} (code ${code})`;
}
