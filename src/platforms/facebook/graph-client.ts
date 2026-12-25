export const GRAPH_API_VERSION = 'v27.0';

export const GraphHost = {
  api: 'https://graph.facebook.com',
  video: 'https://graph-video.facebook.com',
} as const;

export type FormFields = Record<string, string | { file: Blob; name: string }>;

export class FacebookApiError extends Error {
  override readonly name = 'FacebookApiError';
}

interface GraphErrorBody {
  error?: { message?: string; code?: number };
}

/** Minimal Graph API client. The access token goes in the body or a header, never the URL. */
export class GraphClient {
  constructor(
    private readonly fetchFn: typeof fetch,
    private readonly accessToken: string,
  ) {}

  async post<T>(host: string, path: string, fields: FormFields): Promise<T> {
    const form = new FormData();
    form.append('access_token', this.accessToken);
    Object.entries(fields).forEach(([key, value]) =>
      typeof value === 'string' ? form.append(key, value) : form.append(key, value.file, value.name),
    );
    return this.send<T>(`${host}/${GRAPH_API_VERSION}/${path}`, { method: 'POST', body: form });
  }

  /** Sends a file as the raw request body, as Facebook's resumable upload host expects. */
  async uploadBinary<T>(url: string, file: Blob): Promise<T> {
    return this.send<T>(url, {
      method: 'POST',
      headers: { Authorization: `OAuth ${this.accessToken}`, offset: '0', file_size: String(file.size) },
      body: file,
    });
  }

  private async send<T>(url: string, init: RequestInit): Promise<T> {
    const response = await this.fetchFn(url, init);
    const body = (await response.json().catch(() => ({}))) as T & GraphErrorBody;
    if (!response.ok || body.error) {
      throw new FacebookApiError(this.redact(describeError(body, response.status)));
    }
    return body;
  }

  private redact(message: string): string {
    return message.replaceAll(this.accessToken, '***');
  }
}

function describeError(body: GraphErrorBody, status: number): string {
  const message = body.error?.message ?? `HTTP ${status}`;
  const code = body.error?.code;
  return code === undefined ? `Facebook: ${message}` : `Facebook: ${message} (code ${code})`;
}
