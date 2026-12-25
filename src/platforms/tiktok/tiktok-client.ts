import { redactSecrets } from '../shared/redact.js';
export const TIKTOK_API = 'https://open.tiktokapis.com/v2';

export class TikTokApiError extends Error {
  override readonly name = 'TikTokApiError';
}

interface ApiEnvelope<T> {
  data?: T;
  error?: { code?: string; message?: string };
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

export interface RefreshedTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
}

/** Client for TikTok's Open API. Secrets are removed from every error message. */
export class TikTokClient {
  private accessToken = '';

  constructor(
    private readonly fetchFn: typeof fetch,
    private readonly secrets: readonly string[],
  ) {}

  /** Exchanges a refresh token for a new access token and the refresh token that replaces it. */
  refreshTokens(clientKey: string, clientSecret: string, refreshToken: string): Promise<RefreshedTokens> {
    return this.requestTokens({ client_key: clientKey, client_secret: clientSecret, grant_type: 'refresh_token', refresh_token: refreshToken });
  }

  /** Exchanges an authorization code from the login for the first tokens. */
  exchangeCode(clientKey: string, clientSecret: string, code: string, redirectUri: string): Promise<RefreshedTokens> {
    return this.requestTokens({
      client_key: clientKey,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    });
  }

  private async requestTokens(params: Record<string, string>): Promise<RefreshedTokens> {
    const response = await this.fetchFn(`${TIKTOK_API}/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params),
    });
    const body = (await response.json().catch(() => ({}))) as TokenResponse;
    if (!response.ok || !body.access_token || !body.refresh_token) {
      const action = params.grant_type === 'refresh_token' ? 'token refresh' : 'login';
      throw this.error(`${action} failed: ${body.error_description ?? body.error ?? `HTTP ${response.status}`}`);
    }
    this.accessToken = body.access_token;
    return { accessToken: body.access_token, refreshToken: body.refresh_token };
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    const response = await this.fetchFn(`${TIKTOK_API}/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    const envelope = parseJson(await response.text()) as ApiEnvelope<T>;
    const code = envelope.error?.code;
    if (!response.ok || (code !== undefined && code !== 'ok') || envelope.data === undefined) {
      const reason = envelope.error?.message || code || `HTTP ${response.status}`;
      throw this.error(code && code !== 'ok' ? `${reason} (${code})` : reason);
    }
    return envelope.data;
  }

  /** Uploads one chunk of a video. TikTok answers 206 for a chunk and 201 for the last one. */
  async putChunk(url: string, chunk: Blob, range: { first: number; last: number; total: number }, contentType: string) {
    const response = await this.fetchFn(url, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(chunk.size),
        'Content-Range': `bytes ${range.first}-${range.last}/${range.total}`,
      },
      body: chunk,
    });
    if (response.status !== 201 && response.status !== 206) {
      throw this.error(`video upload failed (HTTP ${response.status}).`);
    }
  }

  error(message: string): TikTokApiError {
    return new TikTokApiError(`TikTok: ${redactSecrets(message, [...this.secrets, this.accessToken])}`);
  }
}

/** TikTok post ids are 64-bit integers; read them as strings so they are not rounded. */
const POST_ID_LIST = /("publicaly_available_post_id"\s*:\s*\[)([^\]]*)(\])/;

function parseJson(text: string): unknown {
  const safeText = text.replace(POST_ID_LIST, (_match, start: string, ids: string, end: string) =>
    `${start}${ids.replace(/\d+/g, (id) => `"${id}"`)}${end}`,
  );
  try {
    return JSON.parse(safeText);
  } catch {
    return {};
  }
}
