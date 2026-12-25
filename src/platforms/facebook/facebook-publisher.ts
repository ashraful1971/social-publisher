import { openAsBlob } from 'node:fs';
import { basename } from 'node:path';
import type { Post, Publisher, PublishReceipt } from '../../core/index.js';
import type { FormFields, GraphClient } from '../meta/graph-client.js';
import { GraphHost } from '../meta/graph-client.js';

export type OpenFile = (path: string) => Promise<Blob>;

interface IdResponse {
  id: string;
}
interface PhotoResponse {
  id: string;
  post_id?: string;
}
interface ReelStartResponse {
  video_id: string;
  upload_url: string;
}
interface SuccessResponse {
  success?: boolean;
}

const FACEBOOK_URL = 'https://www.facebook.com';

export class FacebookPublisher implements Publisher {
  constructor(
    private readonly graph: GraphClient,
    private readonly pageId: string,
    private readonly openFile: OpenFile = (path) => openAsBlob(path),
  ) {}

  publish(post: Post): Promise<PublishReceipt> {
    switch (post.kind) {
      case 'text':
        return this.publishText(post.text ?? '');
      case 'photo':
        return post.mediaPaths.length === 1
          ? this.publishPhoto(post.mediaPaths[0] as string, post.text)
          : this.publishAlbum(post.mediaPaths, post.text);
      case 'video':
        return this.publishVideo(post.mediaPaths[0] as string, post.text);
      case 'reel':
        return this.publishReel(post.mediaPaths[0] as string, post.text);
    }
  }

  async verify(): Promise<string> {
    const { name } = await this.graph.get<{ name?: string }>(GraphHost.api, this.pageId, { fields: 'name' });
    return `Page "${name ?? this.pageId}"`;
  }

  private async publishText(message: string): Promise<PublishReceipt> {
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.pageId}/feed`, { message });
    return postReceipt(id);
  }

  private async publishPhoto(path: string, message?: string): Promise<PublishReceipt> {
    const photo = await this.graph.post<PhotoResponse>(GraphHost.api, `${this.pageId}/photos`, {
      source: await this.fileField(path),
      ...optional('message', message),
    });
    return postReceipt(photo.post_id ?? photo.id);
  }

  private async publishAlbum(paths: readonly string[], message?: string): Promise<PublishReceipt> {
    const photoIds = await Promise.all(paths.map((path) => this.uploadUnpublishedPhoto(path)));
    const attachedMedia: FormFields = Object.fromEntries(
      photoIds.map((id, index) => [`attached_media[${index}]`, JSON.stringify({ media_fbid: id })]),
    );
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.pageId}/feed`, {
      ...attachedMedia,
      ...optional('message', message),
    });
    return postReceipt(id);
  }

  private async uploadUnpublishedPhoto(path: string): Promise<string> {
    const { id } = await this.graph.post<IdResponse>(GraphHost.api, `${this.pageId}/photos`, {
      source: await this.fileField(path),
      published: 'false',
    });
    return id;
  }

  private async publishVideo(path: string, description?: string): Promise<PublishReceipt> {
    const { id } = await this.graph.post<IdResponse>(GraphHost.video, `${this.pageId}/videos`, {
      source: await this.fileField(path),
      ...optional('description', description),
    });
    return { remoteId: id, url: `${FACEBOOK_URL}/${this.pageId}/videos/${id}` };
  }

  private async publishReel(path: string, description?: string): Promise<PublishReceipt> {
    const reelsPath = `${this.pageId}/video_reels`;
    const { video_id: videoId, upload_url: uploadUrl } = await this.graph.post<ReelStartResponse>(
      GraphHost.api,
      reelsPath,
      { upload_phase: 'start' },
    );
    this.expectSuccess(await this.graph.uploadBinary<SuccessResponse>(uploadUrl, await this.openFile(path)), 'upload');
    this.expectSuccess(
      await this.graph.post<SuccessResponse>(GraphHost.api, reelsPath, {
        upload_phase: 'finish',
        video_id: videoId,
        video_state: 'PUBLISHED',
        ...optional('description', description),
      }),
      'publish',
    );
    return { remoteId: videoId, url: `${FACEBOOK_URL}/reel/${videoId}` };
  }

  private expectSuccess(response: SuccessResponse, step: string): void {
    if (response.success !== true) {
      throw this.graph.error(`reel ${step} did not succeed.`);
    }
  }

  private async fileField(path: string): Promise<{ file: Blob; name: string }> {
    return { file: await this.openFile(path), name: basename(path) };
  }
}

function postReceipt(postId: string): PublishReceipt {
  return { remoteId: postId, url: `${FACEBOOK_URL}/${postId}` };
}

function optional(key: string, value: string | undefined): Record<string, string> {
  return value ? { [key]: value } : {};
}
