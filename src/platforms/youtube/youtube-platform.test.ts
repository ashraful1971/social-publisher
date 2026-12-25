import { describe, expect, it } from 'vitest';
import type { Channel, Post } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { InMemoryChannelStore } from '../../features/channels/index.js';
import { publishPost } from '../../features/publishing/index.js';
import type { FakeResponse } from '../../testing/fake-fetch.js';
import { fakeFetch } from '../../testing/fake-fetch.js';
import { allMediaPresent } from '../../testing/media-files.js';
import { recordingContext } from '../../testing/publisher-context.js';
import { createYouTubePlatform } from './index.js';

const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=abc';
const credentials = { clientId: 'cid', clientSecret: 'gsecret', refreshToken: 'grefresh' };
const channel: Channel = { id: 'yt', platform: 'youtube', name: 'My channel', credentials };
const openFile = (path: string) => Promise.resolve(new Blob([`bytes of ${path}`]));

const token = (extra: object = {}): FakeResponse => ({ json: { access_token: 'gaccess-token', expires_in: 3599, ...extra } });
const session: FakeResponse = { headers: { location: SESSION } };
const created: FakeResponse = { status: 201, json: { id: 'vid123', snippet: {} } };

function publish(post: Post, responses: FakeResponse[], target = channel) {
  const fake = fakeFetch(responses);
  const context = recordingContext();
  const publisher = createYouTubePlatform({ fetch: fake.fetch, openFile }).createPublisher(target, context);
  return { result: publisher.publish(post), requests: fake.requests, context };
}

describe('YouTube platform', () => {
  it('supports video and reel only', () => {
    expect(createYouTubePlatform().capabilities.kinds).toEqual(['video', 'reel']);
  });

  it('fails when credentials are missing', () => {
    expect(() => createYouTubePlatform().createPublisher({ ...channel, credentials: {} }, recordingContext())).toThrow(
      'YouTube channel "yt" is missing credentials: clientId, clientSecret, refreshToken.',
    );
  });

  it('refreshes the token, starts a resumable upload and sends the video', async () => {
    const { result, requests, context } = publish({ kind: 'video', text: 'Launch day\nDetails here', mediaPaths: ['/clip.mp4'] }, [
      token(),
      session,
      created,
    ]);

    expect(await result).toEqual({ remoteId: 'vid123', url: 'https://www.youtube.com/watch?v=vid123' });
    expect(context.saved).toEqual([]);
    const [refresh, start, upload] = requests;
    expect(refresh?.url).toBe('https://oauth2.googleapis.com/token');
    expect(start).toMatchObject({
      url: 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      method: 'POST',
      headers: {
        Authorization: 'Bearer gaccess-token',
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': '18',
        'X-Upload-Content-Type': 'video/mp4',
      },
      json: {
        snippet: { title: 'Launch day', description: 'Launch day\nDetails here' },
        status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
      },
    });
    expect(upload).toMatchObject({ url: SESSION, method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': '18' } });
    expect(await upload?.body?.text()).toBe('bytes of /clip.mp4');
  });

  it('sends the refresh request form-encoded', async () => {
    let refreshBody: Record<string, string> = {};
    const fake = fakeFetch([token(), session, created]);
    const spy: typeof fetch = (input, init) => {
      if (init?.body instanceof URLSearchParams) refreshBody = Object.fromEntries(init.body);
      return fake.fetch(input, init);
    };

    await createYouTubePlatform({ fetch: spy, openFile }).createPublisher(channel, recordingContext()).publish({ kind: 'video', mediaPaths: ['/v.mp4'] });

    expect(refreshBody).toEqual({ client_id: 'cid', client_secret: 'gsecret', refresh_token: 'grefresh', grant_type: 'refresh_token' });
  });

  it('links a reel as a Short', async () => {
    const { result } = publish({ kind: 'reel', text: 'Quick one', mediaPaths: ['/short.mp4'] }, [token(), session, created]);

    expect(await result).toEqual({ remoteId: 'vid123', url: 'https://www.youtube.com/shorts/vid123' });
  });

  it('saves a new refresh token only when Google sends a different one', async () => {
    const { result, context } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [token({ refresh_token: 'grefresh-2' }), session, created]);

    await result;
    expect(context.saved).toEqual([{ refreshToken: 'grefresh-2' }]);
  });

  it('uses the privacy setting of the channel', async () => {
    const { result, requests } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [token(), session, created], {
      ...channel,
      settings: { privacyStatus: 'private' },
    });

    await result;
    expect(requests[1]?.json).toMatchObject({ status: { privacyStatus: 'private' } });
  });

  it('fails before calling Google when the privacy setting is invalid', async () => {
    const { result, requests } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [], { ...channel, settings: { privacyStatus: 'nope' } });

    await expect(result).rejects.toThrow('privacyStatus must be one of');
    expect(requests).toHaveLength(0);
  });

  it("fails with Google's message when the refresh token is refused", async () => {
    const { result, requests } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [
      { status: 400, json: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' } },
    ]);

    await expect(result).rejects.toThrow('YouTube: token refresh failed: Token has been expired or revoked.');
    expect(requests).toHaveLength(1);
  });

  it("fails with Google's message and reason, without secrets", async () => {
    const { result } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [
      token(),
      { status: 403, json: { error: { code: 403, message: 'Quota exceeded for gaccess-token', errors: [{ reason: 'quotaExceeded' }] } } },
    ]);

    await expect(result).rejects.toThrow('YouTube: Quota exceeded for *** (quotaExceeded)');
  });

  it('fails when the upload does not return a video id', async () => {
    const { result } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [
      token(),
      session,
      { status: 400, json: { error: { code: 400, message: 'Bad title', errors: [{ reason: 'invalidTitle' }] } } },
    ]);

    await expect(result).rejects.toThrow('YouTube: Bad title (invalidTitle)');
  });

  it('publishes through publishPost and skips text posts', async () => {
    const fake = fakeFetch([token(), session, created]);
    const deps = {
      channels: new InMemoryChannelStore([channel]),
      platforms: new PlatformRegistry([createYouTubePlatform({ fetch: fake.fetch, openFile })]),
      mediaFiles: allMediaPresent,
    };

    const [video] = await publishPost({ kind: 'video', mediaPaths: ['/v.mp4'] }, [], deps);
    const [text] = await publishPost({ kind: 'text', text: 'Hi', mediaPaths: [] }, [], deps);

    expect(video).toEqual({ channel, status: 'published', url: 'https://www.youtube.com/watch?v=vid123' });
    expect(text).toMatchObject({ status: 'skipped', reason: 'youtube does not support text posts.' });
  });
});

describe('YouTube verify', () => {
  it('checks that Google renews the token', async () => {
    const fake = fakeFetch([token()]);
    const publisher = createYouTubePlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext());

    expect(await publisher.verify?.()).toBe('Google token renewed (upload permission is checked on the first upload)');
    expect(fake.requests).toHaveLength(1);
  });

  it('fails when Google refuses the refresh token', async () => {
    const fake = fakeFetch([{ status: 400, json: { error: 'invalid_grant', error_description: 'Bad Request' } }]);
    const publisher = createYouTubePlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext());

    await expect(publisher.verify?.()).rejects.toThrow('YouTube: token refresh failed: Bad Request');
  });
});

describe('YouTube login', () => {
  it('builds an offline consent link for the upload scope, with a loopback redirect by default', () => {
    const connector = createYouTubePlatform().connector;
    const url = new URL(connector?.authorizationUrl({ clientId: 'cid', redirectUri: connector.defaultRedirectUri ?? '', state: 's1' }) ?? '');

    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'cid',
      redirect_uri: 'http://127.0.0.1:8085',
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.upload',
      access_type: 'offline',
      prompt: 'consent',
      state: 's1',
    });
  });

  it('exchanges the code for the channel credentials', async () => {
    const fake = fakeFetch([token({ refresh_token: 'first-refresh' })]);

    const credentials = await createYouTubePlatform({ fetch: fake.fetch }).connector?.exchangeCode({
      clientId: 'cid',
      clientSecret: 'gsecret',
      redirectUri: 'http://127.0.0.1:8085',
      code: 'code-1',
    });

    expect(credentials).toEqual({ clientId: 'cid', clientSecret: 'gsecret', refreshToken: 'first-refresh' });
  });

  it('fails when Google returns no refresh token', async () => {
    const fake = fakeFetch([token()]);

    await expect(
      createYouTubePlatform({ fetch: fake.fetch }).connector?.exchangeCode({ clientId: 'cid', clientSecret: 'gsecret', redirectUri: 'http://x', code: 'c' }),
    ).rejects.toThrow('Google returned no refresh token');
  });
});
