import type { AccountConnector } from '../../core/index.js';
import { YouTubeClient } from './youtube-client.js';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const UPLOAD_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';

export function createYouTubeConnector(fetchFn: typeof fetch): AccountConnector {
  return {
    setupHint:
      'Use a Google Cloud OAuth client of type "Desktop app" with the YouTube Data API v3 enabled; ' +
      'add your Google account as a test user while the consent screen is in testing.',
    defaultRedirectUri: 'http://127.0.0.1:8085',
    authorizationUrl: ({ clientId, redirectUri, state }) =>
      `${AUTHORIZE_URL}?${new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: UPLOAD_SCOPE,
        access_type: 'offline',
        prompt: 'consent',
        state,
      }).toString()}`,
    async exchangeCode({ clientId, clientSecret, redirectUri, code }) {
      const client = new YouTubeClient(fetchFn, [clientSecret, code]);
      const { refreshToken } = await client.exchangeCode(clientId, clientSecret, code, redirectUri);
      if (!refreshToken) {
        throw client.error('Google returned no refresh token; remove the app at myaccount.google.com/permissions and connect again.');
      }
      return { clientId, clientSecret, refreshToken };
    },
  };
}
