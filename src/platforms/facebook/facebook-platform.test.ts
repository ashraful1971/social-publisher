import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { recordingContext } from '../../testing/publisher-context.js';
import { PlatformRegistry } from '../../core/index.js';
import { InMemoryChannelStore } from '../../features/channels/index.js';
import { publishPost } from '../../features/publishing/index.js';
import type { Channel, Post } from '../../core/index.js';
import { fakeFetch } from '../../testing/fake-fetch.js';
import { createFacebookPlatform } from './index.js';

const TOKEN = 'page-token-123';
const channel: Channel = { id: 'fb', platform: 'facebook', name: 'My Page', credentials: { pageId: '42', accessToken: TOKEN } };
const openFile = (path: string) => Promise.resolve(new Blob([`bytes of ${path}`]));

function publish(post: Post, responses: Parameters<typeof fakeFetch>[0], target = channel) {
  const fake = fakeFetch(responses);
  const publisher = createFacebookPlatform({ fetch: fake.fetch, openFile }).createPublisher(target, recordingContext());
  return { result: publisher.publish(post), requests: fake.requests };
}

describe('Facebook platform', () => {
  it('supports every post kind', () => {
    expect(createFacebookPlatform().capabilities.kinds).toEqual(['text', 'photo', 'video', 'reel']);
  });

  it('fails when credentials are missing', () => {
    const platform = createFacebookPlatform();
    expect(() => platform.createPublisher({ ...channel, credentials: { pageId: '42' } }, recordingContext())).toThrow(
      'Facebook channel "fb" is missing credentials: accessToken.',
    );
  });

  it('publishes a text post to the page feed', async () => {
    const { result, requests } = publish({ kind: 'text', text: 'Hello', mediaPaths: [] }, [{ json: { id: '42_1' } }]);

    expect(await result).toEqual({ remoteId: '42_1', url: 'https://www.facebook.com/42_1' });
    expect(requests).toMatchObject([
      { url: 'https://graph.facebook.com/v27.0/42/feed', fields: { access_token: TOKEN, message: 'Hello' } },
    ]);
  });

  it('uploads a single photo with its caption', async () => {
    const { result, requests } = publish({ kind: 'photo', text: 'Look', mediaPaths: ['/tmp/a.jpg'] }, [
      { json: { id: '9', post_id: '42_2' } },
    ]);

    expect(await result).toEqual({ remoteId: '42_2', url: 'https://www.facebook.com/42_2' });
    expect(requests).toMatchObject([
      {
        url: 'https://graph.facebook.com/v27.0/42/photos',
        fields: { message: 'Look' },
        files: { source: 'a.jpg:bytes of /tmp/a.jpg' },
      },
    ]);
  });

  it('posts several photos as one post, in the given order', async () => {
    const { result, requests } = publish({ kind: 'photo', text: 'Album', mediaPaths: ['/a.jpg', '/b.jpg'] }, [
      { json: { id: 'p1' } },
      { json: { id: 'p2' } },
      { json: { id: '42_3' } },
    ]);

    expect(await result).toEqual({ remoteId: '42_3', url: 'https://www.facebook.com/42_3' });
    expect(requests.slice(0, 2).map((request) => [request.fields.published, request.files.source])).toEqual([
      ['false', 'a.jpg:bytes of /a.jpg'],
      ['false', 'b.jpg:bytes of /b.jpg'],
    ]);
    expect(requests[2]).toMatchObject({
      url: 'https://graph.facebook.com/v27.0/42/feed',
      fields: {
        message: 'Album',
        'attached_media[0]': '{"media_fbid":"p1"}',
        'attached_media[1]': '{"media_fbid":"p2"}',
      },
    });
  });

  it('uploads a video with its description to the video host', async () => {
    const { result, requests } = publish({ kind: 'video', text: 'Watch', mediaPaths: ['/v.mp4'] }, [{ json: { id: 'v1' } }]);

    expect(await result).toEqual({ remoteId: 'v1', url: 'https://www.facebook.com/42/videos/v1' });
    expect(requests).toMatchObject([
      { url: 'https://graph-video.facebook.com/v27.0/42/videos', fields: { description: 'Watch' }, files: { source: 'v.mp4:bytes of /v.mp4' } },
    ]);
  });

  it('publishes a reel in three steps: start, upload, finish', async () => {
    const uploadUrl = 'https://rupload.facebook.com/video-upload/v27.0/r1';
    const { result, requests } = publish({ kind: 'reel', text: 'Short', mediaPaths: ['/r.mp4'] }, [
      { json: { video_id: 'r1', upload_url: uploadUrl } },
      { json: { success: true } },
      { json: { success: true } },
    ]);

    expect(await result).toEqual({ remoteId: 'r1', url: 'https://www.facebook.com/reel/r1' });
    const [start, upload, finish] = requests;
    expect(start).toMatchObject({ url: 'https://graph.facebook.com/v27.0/42/video_reels', fields: { upload_phase: 'start' } });
    expect(upload).toMatchObject({
      url: uploadUrl,
      headers: { Authorization: `OAuth ${TOKEN}`, offset: '0', file_size: String('bytes of /r.mp4'.length) },
    });
    expect(await upload?.body?.text()).toBe('bytes of /r.mp4');
    expect(finish).toMatchObject({
      url: 'https://graph.facebook.com/v27.0/42/video_reels',
      fields: { upload_phase: 'finish', video_id: 'r1', video_state: 'PUBLISHED', description: 'Short' },
    });
  });

  it('fails a reel when the upload does not succeed', async () => {
    const { result } = publish({ kind: 'reel', mediaPaths: ['/r.mp4'] }, [
      { json: { video_id: 'r1', upload_url: 'https://rupload.facebook.com/x' } },
      { json: { success: false } },
    ]);

    await expect(result).rejects.toThrow('Facebook: reel upload did not succeed.');
  });

  it("reports Facebook's error message and code, without the token", async () => {
    const { result } = publish({ kind: 'text', text: 'Hello', mediaPaths: [] }, [
      { status: 400, json: { error: { message: `Error validating access token ${TOKEN}: session expired`, code: 190 } } },
    ]);

    await expect(result).rejects.toThrow('Facebook: Error validating access token ***: session expired (code 190)');
  });

  it('never puts the token in a URL', async () => {
    const { result, requests } = publish({ kind: 'reel', mediaPaths: ['/r.mp4'] }, [
      { json: { video_id: 'r1', upload_url: 'https://rupload.facebook.com/x' } },
      { json: { success: true } },
      { json: { success: true } },
    ]);
    await result;

    requests.forEach((request) => expect(request.url).not.toContain(TOKEN));
  });
});

describe('Facebook platform with the publishing feature', () => {
  it('publishes to a Facebook channel through publishPost', async () => {
    const fake = fakeFetch([{ json: { id: '42_9' } }]);
    const deps = {
      channels: new InMemoryChannelStore([channel]),
      platforms: new PlatformRegistry([createFacebookPlatform({ fetch: fake.fetch })]),
    };

    const outcomes = await publishPost({ kind: 'text', text: 'Hi', mediaPaths: [] }, [], deps);

    expect(outcomes).toEqual([{ channel, status: 'published', url: 'https://www.facebook.com/42_9' }]);
  });

  it('reads a real local file by default', async () => {
    const path = join(await mkdtemp(join(tmpdir(), 'fb-')), 'photo.jpg');
    await writeFile(path, 'jpeg bytes');
    const fake = fakeFetch([{ json: { id: '1', post_id: '42_1' } }]);

    await createFacebookPlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext()).publish({ kind: 'photo', mediaPaths: [path] });

    expect(fake.requests[0]?.files.source).toBe('photo.jpg:jpeg bytes');
  });
});

describe('Facebook verify', () => {
  it('reads the page name without posting', async () => {
    const fake = fakeFetch([{ json: { name: 'My Page', id: '42' } }]);
    const publisher = createFacebookPlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext());

    expect(await publisher.verify?.()).toBe('Page "My Page"');
    expect(fake.requests[0]).toMatchObject({ url: 'https://graph.facebook.com/v27.0/42?fields=name', method: 'GET', headers: { Authorization: `OAuth ${TOKEN}` } });
  });
});
