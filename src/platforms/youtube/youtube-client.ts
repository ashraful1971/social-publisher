import { redactSecrets } from '../shared/redact.js';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const YOUTUBE_UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/videos';

export class YouTubeApiError extends Error {
  override readonly name = 'YouTubeApiError';
}

interface GoogleErrorBody {
  error?: string | { code?: number; message?: string; errors?: { reason?: string }[] };
  error_description?: string;
}

interface TokenResponse extends GoogleErrorBody {
  access_token?: string;
  refresh_token?: string;
}

/** Client for Google OAuth and YouTube uploads. Secrets are removed from every error message. */
export class YouTubeClient {
  private accessToken = '';

  constructor(
    private readonly fetchFn: typeof fetch,
    private readonly secrets: readonly string[],
  ) {}

  /** Gets a fresh access token. Returns the refresh token too, when Google sends a new one. */
  refreshAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<{ refreshToken?: string }> {
    return this.requestTokens({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' });
  }

  /** Exchanges an authorization code from the login for tokens, including the refresh token. */
  exchangeCode(clientId: string, clientSecret: string, code: string, redirectUri: string): Promise<{ refreshToken?: string }> {
    return this.requestTokens({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });
  }

  private async requestTokens(params: Record<string, string>): Promise<{ refreshToken?: string }> {
    const response = await this.fetchFn(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params),
    });
    const body = (await readJson(response)) as TokenResponse;
    if (!response.ok || !body.access_token) {
      const action = params.grant_type === 'refresh_token' ? 'token refresh' : 'login';
      throw this.error(`${action} failed: ${describeError(body, response.status)}`);
    }
    this.accessToken = body.access_token;
    return body.refresh_token ? { refreshToken: body.refresh_token } : {};
  }

  /** Starts a resumable upload session and returns its URL. */
  async startUpload(metadata: unknown, video: Blob, contentType: string): Promise<string> {
    const response = await this.fetchFn(`${YOUTUBE_UPLOAD_URL}?uploadType=resumable&part=snippet,status`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(video.size),
        'X-Upload-Content-Type': contentType,
      },
      body: JSON.stringify(metadata),
    });
    const sessionUrl = response.headers.get('location');
    if (!response.ok || !sessionUrl) {
      throw this.error(describeError((await readJson(response)) as GoogleErrorBody, response.status));
    }
    return sessionUrl;
  }

  /** Sends the whole video to the upload session and returns the new video id. */
  async upload(sessionUrl: string, video: Blob, contentType: string): Promise<string> {
    const response = await this.fetchFn(sessionUrl, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${this.accessToken}`, 'Content-Type': contentType, 'Content-Length': String(video.size) },
      body: video,
    });
    const body = (await readJson(response)) as GoogleErrorBody & { id?: string };
    if (!response.ok || !body.id) {
      throw this.error(describeError(body, response.status));
    }
    return body.id;
  }

  error(message: string): YouTubeApiError {
    return new YouTubeApiError(`YouTube: ${redactSecrets(message, [...this.secrets, this.accessToken])}`);
  }
}

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => ({}));
}

function describeError(body: GoogleErrorBody, status: number): string {
  if (typeof body.error === 'string') {
    return body.error_description ?? body.error;
  }
  const message = body.error?.message ?? `HTTP ${status}`;
  const reason = body.error?.errors?.[0]?.reason;
  return reason ? `${message} (${reason})` : message;
}
