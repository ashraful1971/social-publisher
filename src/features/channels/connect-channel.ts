import { randomBytes } from 'node:crypto';
import type { Channel, PlatformRegistry } from '../../core/index.js';
import type { ChannelStore } from './channel-store.js';

export interface ConnectChannelInput {
  readonly platform: string;
  readonly id: string;
  readonly name: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri?: string;
}

export interface ConnectChannelDeps {
  readonly channels: ChannelStore;
  readonly platforms: PlatformRegistry;
  /** Shows a message and returns the owner's answer. */
  readonly ask: (message: string) => Promise<string>;
  readonly newState?: () => string;
}

export class ConnectError extends Error {
  override readonly name = 'ConnectError';
}

/**
 * Connects an account by OAuth login: shows the authorization link, reads the address the browser
 * lands on, exchanges the code and saves the channel (replacing one with the same id).
 */
export async function connectChannel(input: ConnectChannelInput, deps: ConnectChannelDeps): Promise<Channel> {
  const platform = deps.platforms.find(input.platform);
  if (!platform) {
    throw new ConnectError(`Unknown platform "${input.platform}". Installed: ${deps.platforms.ids().join(', ')}.`);
  }
  const { connector } = platform;
  if (!connector) {
    throw new ConnectError(`${platform.id} has no login flow; see docs/getting-credentials.md to add it by hand.`);
  }
  const redirectUri = input.redirectUri ?? connector.defaultRedirectUri;
  if (!redirectUri) {
    throw new ConnectError(`${platform.id} needs --redirect-uri: ${connector.setupHint}`);
  }

  const state = (deps.newState ?? randomState)();
  const url = connector.authorizationUrl({ clientId: input.clientId, redirectUri, state });
  const answer = await deps.ask(
    `${connector.setupHint}\n\nOpen this link, approve access, then paste the full address your browser lands on\n` +
      `(the page may fail to load; the address is what matters):\n\n${url}\n\nAddress: `,
  );
  const code = readCode(answer, state);
  const credentials = await connector.exchangeCode({ clientId: input.clientId, clientSecret: input.clientSecret, redirectUri, code });

  const existing = (await deps.channels.list()).find((channel) => channel.id === input.id);
  const channel: Channel = {
    id: input.id,
    platform: platform.id,
    name: input.name,
    credentials,
    ...(existing?.settings && { settings: existing.settings }),
  };
  await deps.channels.saveChannel(channel);
  return channel;
}

function readCode(answer: string, expectedState: string): string {
  let params: URLSearchParams;
  try {
    params = new URL(answer.trim()).searchParams;
  } catch {
    throw new ConnectError('That is not an address. Paste the full address from the browser, starting with http.');
  }
  const error = params.get('error');
  if (error) {
    throw new ConnectError(`Access was not granted: ${params.get('error_description') ?? error}.`);
  }
  if (params.get('state') !== expectedState) {
    throw new ConnectError('The address does not belong to this login (state mismatch). Start again.');
  }
  const code = params.get('code');
  if (!code) {
    throw new ConnectError('The address has no authorization code. Start again.');
  }
  return code;
}

function randomState(): string {
  return randomBytes(16).toString('hex');
}
