import type { AccountConnector } from '../../core/index.js';
import { TikTokClient } from './tiktok-client.js';

const AUTHORIZE_URL = 'https://www.tiktok.com/v2/auth/authorize/';
const SCOPES = 'user.info.basic,video.publish';

export function createTikTokConnector(fetchFn: typeof fetch): AccountConnector {
  return {
    setupHint:
      'Use a TikTok app with Login Kit and the Content Posting API (Direct Post), and an https redirect URI ' +
      'registered in Login Kit (it does not need to load). Client id = the app client key.',
    authorizationUrl: ({ clientId, redirectUri, state }) =>
      `${AUTHORIZE_URL}?${new URLSearchParams({ client_key: clientId, scope: SCOPES, response_type: 'code', redirect_uri: redirectUri, state }).toString()}`,
    async exchangeCode({ clientId, clientSecret, redirectUri, code }) {
      const client = new TikTokClient(fetchFn, [clientSecret, code]);
      const { refreshToken } = await client.exchangeCode(clientId, clientSecret, code, redirectUri);
      return { clientKey: clientId, clientSecret, refreshToken };
    },
  };
}
