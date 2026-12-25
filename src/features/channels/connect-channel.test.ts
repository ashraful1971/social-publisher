import { describe, expect, it } from 'vitest';
import type { AccountConnector, Platform } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { FakePlatform } from '../../testing/fake-platform.js';
import { InMemoryChannelStore } from './channel-store.js';
import { connectChannel } from './connect-channel.js';

const exchanged: { code: string; redirectUri: string }[] = [];
const connector: AccountConnector = {
  setupHint: 'Create an app.',
  defaultRedirectUri: 'http://127.0.0.1:8085',
  authorizationUrl: ({ clientId, redirectUri, state }) => `https://auth.test/?client=${clientId}&redirect=${redirectUri}&state=${state}`,
  exchangeCode: ({ clientId, clientSecret, redirectUri, code }) => {
    exchanged.push({ code, redirectUri });
    return Promise.resolve({ clientId, clientSecret, refreshToken: `refresh-for-${code}` });
  },
};
const video: Platform = {
  id: 'video',
  capabilities: { kinds: ['video'] },
  createPublisher: () => ({ publish: () => Promise.resolve({ remoteId: '1' }) }),
  connector,
};
const input = { platform: 'video', id: 'v', name: 'My videos', clientId: 'cid', clientSecret: 'csecret' };

function setup(answer: string, store = new InMemoryChannelStore([])) {
  const asked: string[] = [];
  const deps = {
    channels: store,
    platforms: new PlatformRegistry([video, new FakePlatform('plain')]),
    ask: (message: string) => (asked.push(message), Promise.resolve(answer)),
    newState: () => 'state123',
  };
  return { deps, asked, store };
}

describe('connectChannel', () => {
  it('shows the link, exchanges the code from the pasted address and saves the channel', async () => {
    const { deps, asked, store } = setup('http://127.0.0.1:8085/?code=abc%2F1&state=state123&scope=x');

    const channel = await connectChannel(input, deps);

    expect(asked[0]).toContain('https://auth.test/?client=cid&redirect=http://127.0.0.1:8085&state=state123');
    expect(asked[0]).toContain('Create an app.');
    expect(exchanged.at(-1)).toEqual({ code: 'abc/1', redirectUri: 'http://127.0.0.1:8085' });
    expect(channel).toEqual({
      id: 'v',
      platform: 'video',
      name: 'My videos',
      credentials: { clientId: 'cid', clientSecret: 'csecret', refreshToken: 'refresh-for-abc/1' },
    });
    expect(await store.list()).toEqual([channel]);
  });

  it('replaces a channel with the same id and keeps its settings', async () => {
    const store = new InMemoryChannelStore([{ id: 'v', platform: 'video', name: 'Old', credentials: { refreshToken: 'old' }, settings: { privacyStatus: 'private' } }]);
    const { deps } = setup('http://127.0.0.1:8085/?code=new&state=state123', store);

    await connectChannel(input, deps);

    expect(await store.list()).toEqual([
      {
        id: 'v',
        platform: 'video',
        name: 'My videos',
        credentials: { clientId: 'cid', clientSecret: 'csecret', refreshToken: 'refresh-for-new' },
        settings: { privacyStatus: 'private' },
      },
    ]);
  });

  it.each([
    ['https://x.test/?code=abc&state=other', 'state mismatch'],
    ['https://x.test/?error=access_denied&error_description=The+user+denied&state=state123', 'Access was not granted: The user denied.'],
    ['https://x.test/?state=state123', 'has no authorization code'],
    ['abc123', 'That is not an address'],
  ])('saves nothing for %s', async (answer, message) => {
    const { deps, store } = setup(answer);

    await expect(connectChannel(input, deps)).rejects.toThrow(message);
    expect(await store.list()).toEqual([]);
  });

  it('points to the guide for platforms without a login flow', async () => {
    await expect(connectChannel({ ...input, platform: 'plain' }, setup('').deps)).rejects.toThrow(
      'plain has no login flow; see docs/getting-credentials.md',
    );
  });

  it('rejects an unknown platform', async () => {
    await expect(connectChannel({ ...input, platform: 'myspace' }, setup('').deps)).rejects.toThrow(
      'Unknown platform "myspace". Installed: video, plain.',
    );
  });

  it('needs a redirect URI when the platform has no default', async () => {
    const withoutDefault: AccountConnector = {
      setupHint: connector.setupHint,
      authorizationUrl: (request) => connector.authorizationUrl(request),
      exchangeCode: (request) => connector.exchangeCode(request),
    };
    const noDefault: Platform = { ...video, id: 'nodefault', connector: withoutDefault };
    const deps = { ...setup('').deps, platforms: new PlatformRegistry([noDefault]) };

    await expect(connectChannel({ ...input, platform: 'nodefault' }, deps)).rejects.toThrow('nodefault needs --redirect-uri: Create an app.');
  });
});
