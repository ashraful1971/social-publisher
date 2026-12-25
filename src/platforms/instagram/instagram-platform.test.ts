import { describe, expect, it } from 'vitest';
import { recordingContext } from '../../testing/publisher-context.js';
import type { Channel, Post } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { InMemoryChannelStore } from '../../features/channels/index.js';
import { publishPost } from '../../features/publishing/index.js';
import { fakeFetch } from '../../testing/fake-fetch.js';
import { createInstagramPlatform } from './index.js';

const TOKEN = 'page-token-456';
const channel: Channel = { id: 'ig', platform: 'instagram', name: 'Me', credentials: { igUserId: '77', accessToken: TOKEN } };
const openFile = (path: string) => Promise.resolve(new Blob([`bytes of ${path}`]));
const sleeps: number[] = [];
const poll = { intervalMs: 10, timeoutMs: 30, sleep: (ms: number) => (sleeps.push(ms), Promise.resolve()) };

const API = 'https://graph.facebook.com/v27.0';
const finished = { json: { status_code: 'FINISHED' } };
const permalink = (url: string) => ({ json: { permalink: url } });

function publish(post: Post, responses: Parameters<typeof fakeFetch>[0]) {
  const fake = fakeFetch(responses);
  const publisher = createInstagramPlatform({ fetch: fake.fetch, openFile, poll }).createPublisher(channel, recordingContext());
  return { result: publisher.publish(post), requests: fake.requests };
}

describe('Instagram platform', () => {
  it('supports photo, video and reel, not text', () => {
    expect(createInstagramPlatform().capabilities.kinds).toEqual(['photo', 'video', 'reel']);
  });

  it('fails when credentials are missing', () => {
    expect(() => createInstagramPlatform().createPublisher({ ...channel, credentials: { accessToken: 'x' } }, recordingContext())).toThrow(
      'Instagram channel "ig" is missing credentials: igUserId.',
    );
  });

  it('publishes a single image from a public URL', async () => {
    const { result, requests } = publish({ kind: 'photo', text: 'Sunset', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { json: { id: 'c1' } },
      finished,
      { json: { id: 'm1' } },
      permalink('https://www.instagram.com/p/abc/'),
    ]);

    expect(await result).toEqual({ remoteId: 'm1', url: 'https://www.instagram.com/p/abc/' });
    expect(requests).toMatchObject([
      { url: `${API}/77/media`, fields: { access_token: TOKEN, image_url: 'https://cdn.test/a.jpg', caption: 'Sunset' } },
      { url: `${API}/c1?fields=status_code%2Cstatus`, headers: { Authorization: `OAuth ${TOKEN}` } },
      { url: `${API}/77/media_publish`, fields: { creation_id: 'c1' } },
      { url: `${API}/m1?fields=permalink` },
    ]);
  });

  it('publishes several images as one carousel, in the given order', async () => {
    const { result, requests } = publish(
      { kind: 'photo', text: 'Trip', mediaPaths: ['https://cdn.test/1.jpg', 'https://cdn.test/2.jpg'] },
      [{ json: { id: 'k1' } }, { json: { id: 'k2' } }, finished, finished, { json: { id: 'car' } }, finished, { json: { id: 'm2' } }, permalink('https://ig/p/2')],
    );

    expect(await result).toEqual({ remoteId: 'm2', url: 'https://ig/p/2' });
    expect(requests.slice(0, 2).map((request) => [request.fields.image_url, request.fields.is_carousel_item])).toEqual([
      ['https://cdn.test/1.jpg', 'true'],
      ['https://cdn.test/2.jpg', 'true'],
    ]);
    expect(requests[4]).toMatchObject({ url: `${API}/77/media`, fields: { media_type: 'CAROUSEL', children: 'k1,k2', caption: 'Trip' } });
    expect(requests[6]).toMatchObject({ url: `${API}/77/media_publish`, fields: { creation_id: 'car' } });
  });

  it('rejects a local image without calling Instagram', async () => {
    const { result, requests } = publish({ kind: 'photo', mediaPaths: ['./a.jpg'] }, []);

    await expect(result).rejects.toThrow('Instagram: images must be public https URLs, not local files (./a.jpg).');
    expect(requests).toHaveLength(0);
  });

  it.each(['video', 'reel'] as const)('uploads a local %s file and publishes it as a reel', async (kind) => {
    const uri = 'https://rupload.facebook.com/ig-api-upload/v27.0/r1';
    const { result, requests } = publish({ kind, text: 'Clip', mediaPaths: ['/v.mp4'] }, [
      { json: { id: 'r1', uri } },
      { json: { success: true } },
      finished,
      { json: { id: 'm3' } },
      permalink('https://ig/reel/3'),
    ]);

    expect(await result).toEqual({ remoteId: 'm3', url: 'https://ig/reel/3' });
    expect(requests[0]).toMatchObject({ url: `${API}/77/media`, fields: { upload_type: 'resumable', media_type: 'REELS', caption: 'Clip' } });
    expect(requests[1]).toMatchObject({ url: uri, headers: { Authorization: `OAuth ${TOKEN}`, offset: '0', file_size: '15' } });
    expect(await requests[1]?.body?.text()).toBe('bytes of /v.mp4');
    expect(requests[3]).toMatchObject({ url: `${API}/77/media_publish`, fields: { creation_id: 'r1' } });
  });

  it('waits while a container is still processing', async () => {
    sleeps.length = 0;
    const { result } = publish({ kind: 'photo', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { json: { id: 'c1' } },
      { json: { status_code: 'IN_PROGRESS' } },
      finished,
      { json: { id: 'm1' } },
      permalink('https://ig/p/1'),
    ]);

    await result;
    expect(sleeps).toEqual([10]);
  });

  it('fails without publishing when processing errors', async () => {
    const { result, requests } = publish({ kind: 'photo', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { json: { id: 'c1' } },
      { json: { status_code: 'ERROR', status: 'Error: unsupported format' } },
    ]);

    await expect(result).rejects.toThrow('Instagram: media processing error: Error: unsupported format.');
    expect(requests.map((request) => request.url)).not.toContain(`${API}/77/media_publish`);
  });

  it('fails when processing does not finish in time', async () => {
    const inProgress = { json: { status_code: 'IN_PROGRESS' } };
    const { result } = publish({ kind: 'photo', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { json: { id: 'c1' } },
      inProgress,
      inProgress,
      inProgress,
      inProgress,
    ]);

    await expect(result).rejects.toThrow('Instagram: media processing did not finish in time.');
  });

  it('reports the post as published without a link when the permalink request fails', async () => {
    const { result } = publish({ kind: 'photo', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { json: { id: 'c1' } },
      finished,
      { json: { id: 'm1' } },
      { status: 500, json: {} },
    ]);

    expect(await result).toEqual({ remoteId: 'm1' });
  });

  it("reports Instagram's error without the token, and never puts the token in a URL", async () => {
    const { result, requests } = publish({ kind: 'photo', mediaPaths: ['https://cdn.test/a.jpg'] }, [
      { status: 400, json: { error: { message: `Bad token ${TOKEN}`, code: 190 } } },
    ]);

    await expect(result).rejects.toThrow('Instagram: Bad token *** (code 190)');
    requests.forEach((request) => expect(request.url).not.toContain(TOKEN));
  });

  it('is skipped for text posts sent to all channels', async () => {
    const deps = {
      channels: new InMemoryChannelStore([channel]),
      platforms: new PlatformRegistry([createInstagramPlatform({ fetch: fakeFetch([]).fetch })]),
    };

    const outcomes = await publishPost({ kind: 'text', text: 'Hi', mediaPaths: [] }, [], deps);

    expect(outcomes).toEqual([{ channel, status: 'skipped', reason: 'instagram does not support text posts.' }]);
  });
});

describe('Instagram verify', () => {
  it('reads the username without posting', async () => {
    const fake = fakeFetch([{ json: { username: 'me.creates' } }]);
    const publisher = createInstagramPlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext());

    expect(await publisher.verify?.()).toBe('@me.creates');
    expect(fake.requests[0]?.url).toBe('https://graph.facebook.com/v27.0/77?fields=username');
  });
});
