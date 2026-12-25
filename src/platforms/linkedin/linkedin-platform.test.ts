import { describe, expect, it } from 'vitest';
import { recordingContext } from '../../testing/publisher-context.js';
import type { Channel, Post } from '../../core/index.js';
import { PlatformRegistry } from '../../core/index.js';
import { InMemoryChannelStore } from '../../features/channels/index.js';
import { publishPost } from '../../features/publishing/index.js';
import type { FakeResponse } from '../../testing/fake-fetch.js';
import { fakeFetch } from '../../testing/fake-fetch.js';
import { createLinkedInPlatform } from './index.js';

const TOKEN = 'li-token-789';
const AUTHOR = 'urn:li:person:abc';
const channel: Channel = { id: 'li', platform: 'linkedin', name: 'Me', credentials: { author: AUTHOR, accessToken: TOKEN } };
const openFile = (path: string) => Promise.resolve(new Blob([`bytes of ${path}`]));
const poll = { intervalMs: 10, timeoutMs: 20, sleep: () => Promise.resolve() };

const API = 'https://api.linkedin.com/rest';
const created = (urn: string): FakeResponse => ({ status: 201, headers: { 'x-restli-id': urn } });
const imageInit = (n: number): FakeResponse => ({ json: { value: { uploadUrl: `https://up.test/img${n}`, image: `urn:li:image:${n}` } } });

function publish(post: Post, responses: FakeResponse[], target = channel) {
  const fake = fakeFetch(responses);
  const publisher = createLinkedInPlatform({ fetch: fake.fetch, openFile, poll }).createPublisher(target, recordingContext());
  return { result: publisher.publish(post), requests: fake.requests };
}

const basePost = {
  author: AUTHOR,
  visibility: 'PUBLIC',
  distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
  lifecycleState: 'PUBLISHED',
  isReshareDisabledByAuthor: false,
};

describe('LinkedIn platform', () => {
  it('supports every post kind', () => {
    expect(createLinkedInPlatform().capabilities.kinds).toEqual(['text', 'photo', 'video', 'reel']);
  });

  it.each([
    [{ accessToken: 'x' }, 'missing credentials: author.'],
    [{ author: 'abc', accessToken: 'x' }, 'author must be urn:li:person:<id> or urn:li:organization:<id>.'],
  ])('rejects bad credentials %o', (credentials, message) => {
    expect(() => createLinkedInPlatform().createPublisher({ ...channel, credentials }, recordingContext())).toThrow(message);
  });

  it('publishes a text post with versioned headers and escaped text', async () => {
    const { result, requests } = publish({ kind: 'text', text: 'Big news (really) #launch', mediaPaths: [] }, [
      created('urn:li:share:1'),
    ]);

    expect(await result).toEqual({ remoteId: 'urn:li:share:1', url: 'https://www.linkedin.com/feed/update/urn:li:share:1/' });
    expect(requests[0]).toMatchObject({
      url: `${API}/posts`,
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Linkedin-Version': '202611', 'X-Restli-Protocol-Version': '2.0.0' },
      json: { ...basePost, commentary: 'Big news \\(really\\) {hashtag|\\#|launch}' },
    });
  });

  it('posts as a company page when the author is an organization', async () => {
    const organization = { ...channel, credentials: { author: 'urn:li:organization:9', accessToken: TOKEN } };
    const { result, requests } = publish({ kind: 'text', text: 'Hi', mediaPaths: [] }, [created('urn:li:share:2')], organization);

    await result;
    expect(requests[0]?.json).toMatchObject({ author: 'urn:li:organization:9' });
  });

  it('uploads one image and posts it', async () => {
    const { result, requests } = publish({ kind: 'photo', text: 'Pic', mediaPaths: ['/a.jpg'] }, [
      imageInit(1),
      { status: 201 },
      created('urn:li:share:3'),
    ]);

    await result;
    expect(requests[0]).toMatchObject({ url: `${API}/images?action=initializeUpload`, json: { initializeUploadRequest: { owner: AUTHOR } } });
    expect(requests[1]).toMatchObject({ url: 'https://up.test/img1', method: 'PUT', headers: { Authorization: `Bearer ${TOKEN}` } });
    expect(await requests[1]?.body?.text()).toBe('bytes of /a.jpg');
    expect(requests[2]?.json).toMatchObject({ commentary: 'Pic', content: { media: { id: 'urn:li:image:1' } } });
  });

  it('posts several images as one multi-image post, in order', async () => {
    const { result, requests } = publish({ kind: 'photo', mediaPaths: ['/a.jpg', '/b.jpg'] }, [
      imageInit(1),
      { status: 201 },
      imageInit(2),
      { status: 201 },
      created('urn:li:share:4'),
    ]);

    await result;
    expect(requests[4]?.json).toMatchObject({
      commentary: '',
      content: { multiImage: { images: [{ id: 'urn:li:image:1' }, { id: 'urn:li:image:2' }] } },
    });
  });

  it.each(['video', 'reel'] as const)('uploads a %s in parts, finalizes, waits and posts it', async (kind) => {
    // 'bytes of /v.mp4' is 15 bytes: two parts, 0-7 and 8-14.
    const { result, requests } = publish({ kind, text: 'Clip', mediaPaths: ['/v.mp4'] }, [
      {
        json: {
          value: {
            video: 'urn:li:video:5',
            uploadToken: 'tok',
            uploadInstructions: [
              { uploadUrl: 'https://up.test/p1', firstByte: 0, lastByte: 7 },
              { uploadUrl: 'https://up.test/p2', firstByte: 8, lastByte: 14 },
            ],
          },
        },
      },
      { headers: { etag: '"e1"' } },
      { headers: { etag: '"e2"' } },
      { json: {} },
      { json: { status: 'PROCESSING' } },
      { json: { status: 'AVAILABLE' } },
      created('urn:li:share:5'),
    ]);

    await result;
    expect(requests[0]).toMatchObject({
      url: `${API}/videos?action=initializeUpload`,
      json: { initializeUploadRequest: { owner: AUTHOR, fileSizeBytes: 15, uploadCaptions: false, uploadThumbnail: false } },
    });
    expect(requests[1]?.headers.Authorization).toBeUndefined();
    expect([await requests[1]?.body?.text(), await requests[2]?.body?.text()]).toEqual(['bytes of', ' /v.mp4']);
    expect(requests[3]).toMatchObject({
      url: `${API}/videos?action=finalizeUpload`,
      json: { finalizeUploadRequest: { video: 'urn:li:video:5', uploadToken: 'tok', uploadedPartIds: ['e1', 'e2'] } },
    });
    expect(requests[4]?.url).toBe(`${API}/videos/urn%3Ali%3Avideo%3A5`);
    expect(requests[6]?.json).toMatchObject({ commentary: 'Clip', content: { media: { id: 'urn:li:video:5' } } });
  });

  const videoUpload: FakeResponse[] = [
    { json: { value: { video: 'urn:li:video:6', uploadInstructions: [{ uploadUrl: 'https://up.test/p', firstByte: 0, lastByte: 14 }] } } },
    { headers: { etag: 'e' } },
    { json: {} },
  ];

  it('posts the video right away when the token cannot read its status', async () => {
    const { result } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [
      ...videoUpload,
      { status: 403, json: { message: 'Not enough permissions' } },
      created('urn:li:share:6'),
    ]);

    expect(await result).toMatchObject({ remoteId: 'urn:li:share:6' });
  });

  it('fails without posting when video processing fails', async () => {
    const { result, requests } = publish({ kind: 'video', mediaPaths: ['/v.mp4'] }, [
      ...videoUpload,
      { json: { status: 'PROCESSING_FAILED' } },
    ]);

    await expect(result).rejects.toThrow('LinkedIn: video processing failed.');
    expect(requests.map((request) => request.url)).not.toContain(`${API}/posts`);
  });

  it("reports LinkedIn's message and status without the token", async () => {
    const { result } = publish({ kind: 'text', text: 'Hi', mediaPaths: [] }, [
      { status: 401, json: { message: `Invalid access token ${TOKEN}`, status: 401 } },
    ]);

    await expect(result).rejects.toThrow('LinkedIn: Invalid access token *** (HTTP 401)');
  });

  it('publishes through publishPost', async () => {
    const fake = fakeFetch([created('urn:li:share:7')]);
    const deps = {
      channels: new InMemoryChannelStore([channel]),
      platforms: new PlatformRegistry([createLinkedInPlatform({ fetch: fake.fetch })]),
    };

    const outcomes = await publishPost({ kind: 'text', text: 'Hi', mediaPaths: [] }, [], deps);

    expect(outcomes).toEqual([{ channel, status: 'published', url: 'https://www.linkedin.com/feed/update/urn:li:share:7/' }]);
  });
});

describe('LinkedIn verify', () => {
  function verify(response: FakeResponse) {
    const fake = fakeFetch([response]);
    return { result: createLinkedInPlatform({ fetch: fake.fetch }).createPublisher(channel, recordingContext()).verify?.(), requests: fake.requests };
  }

  it('shows the member name', async () => {
    const { result, requests } = verify({ json: { sub: 'abc', name: 'Ash Kit' } });

    expect(await result).toBe('Ash Kit, posting as urn:li:person:abc');
    expect(requests[0]).toMatchObject({ url: 'https://api.linkedin.com/v2/userinfo', headers: { Authorization: `Bearer ${TOKEN}` } });
  });

  it('accepts a valid token without the profile scope', async () => {
    expect(await verify({ status: 403, json: { message: 'Not enough permissions' } }).result).toBe(
      'token valid (profile not readable), posting as urn:li:person:abc',
    );
  });

  it('fails for an invalid token', async () => {
    await expect(verify({ status: 401, json: { message: 'Invalid access token' } }).result).rejects.toThrow('LinkedIn: Invalid access token (HTTP 401)');
  });
});
