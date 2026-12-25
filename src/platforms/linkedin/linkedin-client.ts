import { redactSecrets } from '../shared/redact.js';
export const LINKEDIN_API = 'https://api.linkedin.com/rest';
export const LINKEDIN_VERSION = '202611';
export const LINKEDIN_USERINFO = 'https://api.linkedin.com/v2/userinfo';

export class LinkedInApiError extends Error {
  override readonly name = 'LinkedInApiError';

  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

export interface JsonResponse<T> {
  readonly data: T;
  readonly headers: Headers;
}

interface LinkedInErrorBody {
  message?: string;
}

/** Client for LinkedIn's versioned REST API. The token is sent only in the Authorization header. */
export class LinkedInClient {
  constructor(
    private readonly fetchFn: typeof fetch,
    private readonly accessToken: string,
  ) {}

  get<T>(path: string): Promise<JsonResponse<T>> {
    return this.send<T>(`${LINKEDIN_API}/${path}`, { method: 'GET', headers: this.apiHeaders() });
  }

  /** The signed-in member, from the OpenID userinfo endpoint (outside the versioned API). */
  userInfo<T>(): Promise<JsonResponse<T>> {
    return this.send<T>(LINKEDIN_USERINFO, { method: 'GET', headers: { Authorization: `Bearer ${this.accessToken}` } });
  }

  post<T>(path: string, body: unknown): Promise<JsonResponse<T>> {
    return this.send<T>(`${LINKEDIN_API}/${path}`, {
      method: 'POST',
      headers: { ...this.apiHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  /** Uploads bytes to a LinkedIn upload URL. Image URLs need the token; video part URLs must not get it. */
  async put(url: string, body: Blob, { authorized }: { authorized: boolean }): Promise<Headers> {
    const headers: Record<string, string> = { 'Content-Type': 'application/octet-stream' };
    if (authorized) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }
    const { headers: responseHeaders } = await this.send<unknown>(url, { method: 'PUT', headers, body });
    return responseHeaders;
  }

  /** An error for this platform, with the token removed. */
  error(message: string, status?: number): LinkedInApiError {
    return new LinkedInApiError(`LinkedIn: ${redactSecrets(message, [this.accessToken])}`, status);
  }

  private apiHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      'Linkedin-Version': LINKEDIN_VERSION,
      'X-Restli-Protocol-Version': '2.0.0',
    };
  }

  private async send<T>(url: string, init: RequestInit): Promise<JsonResponse<T>> {
    const response = await this.fetchFn(url, init);
    const text = await response.text();
    const data = (text ? safeJson(text) : {}) as T & LinkedInErrorBody;
    if (!response.ok) {
      throw this.error(`${data.message ?? response.statusText} (HTTP ${response.status})`, response.status);
    }
    return { data, headers: response.headers };
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
