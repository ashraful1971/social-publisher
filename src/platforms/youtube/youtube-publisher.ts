import { extname } from 'node:path';
import type { Channel, Post, PublisherContext, Publisher, PublishReceipt } from '../../core/index.js';
import type { YouTubeCredentials } from './credentials.js';
import { buildVideoMetadata } from './video-metadata.js';
import type { YouTubeClient } from './youtube-client.js';

export type OpenFile = (path: string) => Promise<Blob>;

const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.avi': 'video/x-msvideo',
  '.mkv': 'video/x-matroska',
};

export interface YouTubePublisherDeps {
  readonly client: YouTubeClient;
  readonly credentials: YouTubeCredentials;
  readonly channel: Channel;
  readonly context: PublisherContext;
  readonly openFile: OpenFile;
}

export class YouTubePublisher implements Publisher {
  constructor(private readonly deps: YouTubePublisherDeps) {}

  async publish(post: Post): Promise<PublishReceipt> {
    const { client } = this.deps;
    const videoPath = post.mediaPaths[0] as string;
    const metadata = buildVideoMetadata(post.text, videoPath, this.deps.channel.settings);
    const video = await this.deps.openFile(videoPath);
    await this.refreshAccessToken();

    const contentType = CONTENT_TYPES[extname(videoPath).toLowerCase()] ?? 'video/*';
    const sessionUrl = await client.startUpload(metadata, video, contentType);
    const videoId = await client.upload(sessionUrl, video, contentType);

    const url = post.kind === 'reel' ? `https://www.youtube.com/shorts/${videoId}` : `https://www.youtube.com/watch?v=${videoId}`;
    return { remoteId: videoId, url };
  }

  /** The upload scope cannot read the channel, so the check is that Google renews the token. */
  async verify(): Promise<string> {
    await this.refreshAccessToken();
    return 'Google token renewed (upload permission is checked on the first upload)';
  }

  private async refreshAccessToken(): Promise<void> {
    const { clientId, clientSecret, refreshToken } = this.deps.credentials;
    const renewed = await this.deps.client.refreshAccessToken(clientId, clientSecret, refreshToken);
    if (renewed.refreshToken && renewed.refreshToken !== refreshToken) {
      await this.deps.context.saveCredentials({ refreshToken: renewed.refreshToken });
    }
  }
}
