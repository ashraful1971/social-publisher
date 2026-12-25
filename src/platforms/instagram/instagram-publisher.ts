import { openAsBlob } from 'node:fs';
import type { Post, Publisher, PublishReceipt } from '../../core/index.js';
import type { FormFields, GraphClient } from '../meta/graph-client.js';
import { GraphHost } from '../meta/graph-client.js';
import type { PollOptions } from '../shared/polling.js';
import { waitUntilReady } from './container-poller.js';

export type OpenFile = (path: string) => Promise<Blob>;

interface IdResponse {
  id: string;
}
interface ResumableContainerResponse {
  id: string;
  uri: string;
}
interface SuccessResponse {
  success?: boolean;
}
interface PermalinkResponse {
  permalink?: string;
}

export class InstagramPublisher implements Publisher {
  constructor(
    private readonly graph: GraphClient,
    private readonly igUserId: string,
    private readonly poll: PollOptions,
    private readonly openFile: OpenFile = (path) => openAsBlob(path),
  ) {}

  async publish(post: Post): Promise<PublishReceipt> {
    const containerId = await this.createContainer(post);
    await waitUntilReady(this.graph, containerId, this.poll);
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.igUserId}/media_publish`, {
      creation_id: containerId,
    });
    return this.receipt(id);
  }

  async verify(): Promise<string> {
    const { username } = await this.graph.get<{ username?: string }>(GraphHost.api, this.igUserId, { fields: 'username' });
    return username ? `@${username}` : `account ${this.igUserId}`;
  }

  private createContainer(post: Post): Promise<string> {
    switch (post.kind) {
      case 'photo':
        return post.mediaPaths.length === 1
          ? this.createImageContainer(post.mediaPaths[0] as string, optional('caption', post.text))
          : this.createCarouselContainer(post.mediaPaths, post.text);
      case 'video':
      case 'reel':
        return this.createReelContainer(post.mediaPaths[0] as string, post.text);
      case 'text':
        throw this.graph.error('text posts are not supported.');
    }
  }

  private async createImageContainer(imageUrl: string, fields: FormFields): Promise<string> {
    if (!isPublicUrl(imageUrl)) {
      throw this.graph.error(`images must be public https URLs, not local files (${imageUrl}).`);
    }
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.igUserId}/media`, {
      image_url: imageUrl,
      ...fields,
    });
    return id;
  }

  private async createCarouselContainer(imageUrls: readonly string[], caption?: string): Promise<string> {
    const childIds: string[] = [];
    for (const imageUrl of imageUrls) {
      childIds.push(await this.createImageContainer(imageUrl, { is_carousel_item: 'true' }));
    }
    await Promise.all(childIds.map((childId) => waitUntilReady(this.graph, childId, this.poll)));
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.igUserId}/media`, {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      ...optional('caption', caption),
    });
    return id;
  }

  private async createReelContainer(videoPath: string, caption?: string): Promise<string> {
    const video = await this.openFile(videoPath);
    const container = await this.graph.post<ResumableContainerResponse>(GraphHost.api, `${this.igUserId}/media`, {
      upload_type: 'resumable',
      media_type: 'REELS',
      ...optional('caption', caption),
    });
    const upload = await this.graph.uploadBinary<SuccessResponse>(container.uri, video);
    if (upload.success !== true) {
      throw this.graph.error('video upload did not succeed.');
    }
    return container.id;
  }

  /** The link is best effort: the post is already published if it cannot be fetched. */
  private async receipt(mediaId: string): Promise<PublishReceipt> {
    const { permalink } = await this.graph
      .get<PermalinkResponse>(GraphHost.api, mediaId, { fields: 'permalink' })
      .catch((): PermalinkResponse => ({}));
    return permalink ? { remoteId: mediaId, url: permalink } : { remoteId: mediaId };
  }
}

function isPublicUrl(path: string): boolean {
  return /^https:\/\//i.test(path);
}

function optional(key: string, value: string | undefined): Record<string, string> {
  return value ? { [key]: value } : {};
}
