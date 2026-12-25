import { describe, expect, it } from 'vitest';
import type { Channel, Post } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { InMemoryChannelStore } from '../../features/channels/index.js';
import { publishPost } from '../../features/publishing/index.js';
import type { FakeResponse } from '../../testing/fake-fetch.js';
import { fakeFetch } from '../../testing/fake-fetch.js';
import { allMediaPresent } from '../../testing/media-files.js';
import { recordingContext } from '../../testing/publisher-context.js';
import { createTikTokPlatform } from './index.js';

const API = 'https://open.tiktokapis.com/v2';
const UPLOAD = 'https://upload.test/video?id=1';
const credentials = { clientKey: 'ck', clientSecret: 'secret-xyz', refreshToken: 'refresh-old' };
const channel: Channel = { id: 'tt', platform: 'tiktok', name: 'Me', credentials };
const video: Post = { kind: 'video', text: 'My clip', mediaPaths: ['/clip.mp4'] };
const openFile = (path: string) => Promise.resolve(new Blob([`bytes of ${path}`])); // 18 bytes
const poll = { intervalMs: 10, timeoutMs: 20, sleep: () => Promise.resolve() };

const refreshed: FakeResponse = { json: { access_token: 'access-new', refresh_token: 'refresh-new', expires_in: 7200 } };
const creator = (options = ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY']): FakeResponse => ({
  json: { data: { creator_username: 'me', privacy_level_options: options }, error: { code: 'ok' } },
});
const init: FakeResponse = { json: { data: { publish_id: 'v_pub_1', upload_url: UPLOAD }, error: { code: 'ok' } } };
const uploaded: FakeResponse = { status: 201 };
const status = (data: object): FakeResponse => ({ json: { data, error: { code: 'ok' } } });
// Raw JSON: the id is larger than JavaScript numbers can hold exactly.
const complete: FakeResponse = {
  raw: '{"data":{"status":"PUBLISH_COMPLETE","publicaly_available_post_id":[7300000000000000001]},"error":{"code":"ok"}}',
};

function publish(post: Post, responses: FakeResponse[], target = channel, chunkRules?: { singleChunkMax: number; chunkSize: number }) {
  const fake = fakeFetch(responses);
  const context = recordingContext();
  const platform = createTikTokPlatform({ fetch: fake.fetch, openFile, poll, ...(chunkRules && { chunkRules }) });
  return { result: platform.createPublisher(target, context).publish(post), requests: fake.requests, context };
}

describe('TikTok platform', () => {
  it('supports video and reel only', () => {
    expect(createTikTokPlatform().capabilities.kinds).toEqual(['video', 'reel']);
  });

  it('fails when credentials are missing', () => {
    expect(() => createTikTokPlatform().createPublisher({ ...channel, credentials: { clientKey: 'ck' } }, recordingContext())).toThrow(
      'TikTok channel "tt" is missing credentials: clientSecret, refreshToken.',
    );
  });

  it('refreshes the token, saves the new refresh token, uploads and publishes', async () => {
    const { result, requests, context } = publish(video, [refreshed, creator(), init, uploaded, status({ status: 'PROCESSING_UPLOAD' }), complete]);

    expect(await result).toEqual({
      remoteId: '7300000000000000001',
      url: 'https://www.tiktok.com/@me/video/7300000000000000001',
    });
    expect(context.saved).toEqual([{ refreshToken: 'refresh-new' }]);

    const [refresh, creatorInfo, initRequest, upload] = requests;
    expect(refresh?.url).toBe(`${API}/oauth/token/`);
    expect(creatorInfo).toMatchObject({ url: `${API}/post/publish/creator_info/query/`, headers: { Authorization: 'Bearer access-new' } });
    expect(initRequest).toMatchObject({
      url: `${API}/post/publish/video/init/`,
      json: {
        post_info: { privacy_level: 'PUBLIC_TO_EVERYONE', title: 'My clip', brand_content_toggle: false, brand_organic_toggle: false },
        source_info: { source: 'FILE_UPLOAD', video_size: 18, chunk_size: 18, total_chunk_count: 1 },
      },
    });
    expect(upload).toMatchObject({
      url: UPLOAD,
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': '18', 'Content-Range': 'bytes 0-17/18' },
    });
    expect(requests[4]).toMatchObject({ url: `${API}/post/publish/status/fetch/`, json: { publish_id: 'v_pub_1' } });
  });

  it('sends the refresh request form-encoded with the client secret', async () => {
    const fake = fakeFetch([]);
    const spy: typeof fetch = (input, requestInit) => {
      const body = requestInit?.body as URLSearchParams;
      expect(Object.fromEntries(body)).toEqual({
        client_key: 'ck',
        client_secret: 'secret-xyz',
        grant_type: 'refresh_token',
        refresh_token: 'refresh-old',
      });
      expect(requestInit?.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
      return fake.fetch(input, requestInit).catch(() => new Response(JSON.stringify({ error: 'invalid_grant', error_description: 'Refresh token is invalid' }), { status: 400 }));
    };
    const publisher = createTikTokPlatform({ fetch: spy, openFile, poll }).createPublisher(channel, recordingContext());

    await expect(publisher.publish(video)).rejects.toThrow('TikTok: token refresh failed: Refresh token is invalid');
  });

  it('uploads a large file in chunks with Content-Range', async () => {
    const { result, requests } = publish(video, [refreshed, creator(), init, { status: 206 }, { status: 206 }, uploaded, complete], channel, {
      singleChunkMax: 10,
      chunkSize: 6,
    });

    await result;
    expect(requests[2]?.json).toMatchObject({ source_info: { video_size: 18, chunk_size: 6, total_chunk_count: 3 } });
    expect(requests.slice(3, 6).map((request) => request.headers['Content-Range'])).toEqual([
      'bytes 0-5/18',
      'bytes 6-11/18',
      'bytes 12-17/18',
    ]);
  });

  it('uses the privacy level from the channel settings', async () => {
    const { result, requests } = publish(video, [refreshed, creator(), init, uploaded, complete], {
      ...channel,
      settings: { privacyLevel: 'SELF_ONLY' },
    });

    await result;
    expect(requests[2]?.json).toMatchObject({ post_info: { privacy_level: 'SELF_ONLY' } });
  });

  it('falls back to private when the account cannot post publicly', async () => {
    const { result, requests } = publish(video, [refreshed, creator(['FOLLOWER_OF_CREATOR', 'SELF_ONLY']), init, uploaded, complete]);

    await result;
    expect(requests[2]?.json).toMatchObject({ post_info: { privacy_level: 'SELF_ONLY' } });
  });

  it('fails before uploading when the privacy setting is not allowed', async () => {
    const { result, requests } = publish(video, [refreshed, creator(['SELF_ONLY'])], {
      ...channel,
      settings: { privacyLevel: 'PUBLIC_TO_EVERYONE' },
    });

    await expect(result).rejects.toThrow('TikTok: privacy level PUBLIC_TO_EVERYONE is not allowed for this account; allowed: SELF_ONLY.');
    expect(requests).toHaveLength(2);
  });

  it('keeps the new refresh token saved when publishing fails later', async () => {
    const { result, context } = publish(video, [
      refreshed,
      { status: 403, json: { error: { code: 'unaudited_client_can_only_post_to_private_accounts', message: 'Unaudited client' } } },
    ]);

    await expect(result).rejects.toThrow('TikTok: Unaudited client (unaudited_client_can_only_post_to_private_accounts)');
    expect(context.saved).toEqual([{ refreshToken: 'refresh-new' }]);
  });

  it("fails with TikTok's reason when publishing fails", async () => {
    const { result } = publish(video, [refreshed, creator(), init, uploaded, status({ status: 'FAILED', fail_reason: 'duration_check_failed' })]);

    await expect(result).rejects.toThrow('TikTok: publishing failed: duration_check_failed.');
  });

  it('says it is still processing when TikTok does not finish in time', async () => {
    const processing = status({ status: 'PROCESSING_UPLOAD' });
    const { result } = publish(video, [refreshed, creator(), init, uploaded, processing, processing, processing]);

    await expect(result).rejects.toThrow('TikTok: still processing (publish id v_pub_1)');
  });

  it('reports published without a link while the post is not yet public', async () => {
    const { result } = publish(video, [refreshed, creator(), init, uploaded, status({ status: 'PUBLISH_COMPLETE', publicaly_available_post_id: [] })]);

    expect(await result).toEqual({ remoteId: 'v_pub_1' });
  });

  it('never shows secrets in errors', async () => {
    const { result } = publish(video, [
      refreshed,
      { status: 401, json: { error: { code: 'access_token_invalid', message: 'token access-new and secret-xyz are bad' } } },
    ]);

    await expect(result).rejects.toThrow('TikTok: token *** and *** are bad (access_token_invalid)');
  });

  it('saves the rotated token to the channel store through publishPost, and skips photos', async () => {
    const fake = fakeFetch([refreshed, creator(), init, uploaded, complete]);
    const store = new InMemoryChannelStore([channel]);
    const deps = {
      channels: store,
      platforms: new PlatformRegistry([createTikTokPlatform({ fetch: fake.fetch, openFile, poll })]),
      mediaFiles: allMediaPresent,
    };

    const [outcome] = await publishPost(video, [], deps);
    const [photoOutcome] = await publishPost({ kind: 'photo', mediaPaths: ['https://x.test/a.jpg'] }, [], deps);

    expect(outcome?.status).toBe('published');
    expect((await store.list())[0]?.credentials).toEqual({ ...credentials, refreshToken: 'refresh-new' });
    expect(photoOutcome).toMatchObject({ status: 'skipped', reason: 'tiktok does not support photo posts.' });
  });
});

describe('TikTok verify', () => {
  it('refreshes the token, saves it and shows the account and privacy options', async () => {
    const fake = fakeFetch([refreshed, creator(['SELF_ONLY'])]);
    const context = recordingContext();
    const publisher = createTikTokPlatform({ fetch: fake.fetch }).createPublisher(channel, context);

    expect(await publisher.verify?.()).toBe('@me (privacy options: SELF_ONLY)');
    expect(context.saved).toEqual([{ refreshToken: 'refresh-new' }]);
  });
});

describe('TikTok login', () => {
  it('builds the authorization link with the publishing scope', () => {
    const url = new URL(createTikTokPlatform().connector?.authorizationUrl({ clientId: 'ck', redirectUri: 'https://me.test/cb', state: 's1' }) ?? '');

    expect(url.origin + url.pathname).toBe('https://www.tiktok.com/v2/auth/authorize/');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_key: 'ck',
      scope: 'user.info.basic,video.publish',
      response_type: 'code',
      redirect_uri: 'https://me.test/cb',
      state: 's1',
    });
  });

  it('exchanges the code for the channel credentials', async () => {
    let sent: Record<string, string> = {};
    const fetchFn: typeof fetch = (_input, init) => {
      sent = Object.fromEntries(init?.body as URLSearchParams);
      return Promise.resolve(new Response(JSON.stringify({ access_token: 'a', refresh_token: 'first-refresh' })));
    };

    const credentials = await createTikTokPlatform({ fetch: fetchFn }).connector?.exchangeCode({
      clientId: 'ck',
      clientSecret: 'secret-xyz',
      redirectUri: 'https://me.test/cb',
      code: 'code-1',
    });

    expect(sent).toEqual({ client_key: 'ck', client_secret: 'secret-xyz', code: 'code-1', grant_type: 'authorization_code', redirect_uri: 'https://me.test/cb' });
    expect(credentials).toEqual({ clientKey: 'ck', clientSecret: 'secret-xyz', refreshToken: 'first-refresh' });
  });

  it('reports a refused login', async () => {
    const fetchFn: typeof fetch = () =>
      Promise.resolve(new Response(JSON.stringify({ error: 'invalid_request', error_description: 'Redirect_uri is not matched' }), { status: 400 }));

    await expect(
      createTikTokPlatform({ fetch: fetchFn }).connector?.exchangeCode({ clientId: 'ck', clientSecret: 'secret-xyz', redirectUri: 'https://x', code: 'c' }),
    ).rejects.toThrow('TikTok: login failed: Redirect_uri is not matched');
  });
});
