import { extname } from 'node:path';
import type { Post, PublisherContext, Publisher, PublishReceipt } from '../../core/index.js';
import type { PollOptions } from '../shared/polling.js';
import { pollUntil } from '../shared/polling.js';
import type { ChunkRules } from './chunk-plan.js';
import { planChunks } from './chunk-plan.js';
import type { TikTokCredentials } from './credentials.js';
import type { TikTokClient } from './tiktok-client.js';

export type OpenFile = (path: string) => Promise<Blob>;

interface CreatorInfo {
  creator_username?: string;
  privacy_level_options?: string[];
}
interface InitResponse {
  publish_id: string;
  upload_url: string;
}
interface StatusResponse {
  status?: string;
  fail_reason?: string;
  publicaly_available_post_id?: (string | number)[];
}

const PUBLIC = 'PUBLIC_TO_EVERYONE';
const PRIVATE = 'SELF_ONLY';
const CONTENT_TYPES: Record<string, string> = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' };

export interface TikTokPublisherDeps {
  readonly client: TikTokClient;
  readonly credentials: TikTokCredentials;
  readonly context: PublisherContext;
  readonly privacyLevel: string | undefined;
  readonly openFile: OpenFile;
  readonly poll: PollOptions;
  readonly chunkRules: ChunkRules;
}

export class TikTokPublisher implements Publisher {
  constructor(private readonly deps: TikTokPublisherDeps) {}

  async publish(post: Post): Promise<PublishReceipt> {
    const { client } = this.deps;
    const videoPath = post.mediaPaths[0] as string;
    const video = await this.deps.openFile(videoPath);
    await this.refreshTokens();

    const creator = await client.post<CreatorInfo>('post/publish/creator_info/query/');
    const plan = planChunks(video.size, this.deps.chunkRules);
    const init = await client.post<InitResponse>('post/publish/video/init/', {
      post_info: {
        privacy_level: this.choosePrivacy(creator.privacy_level_options ?? []),
        ...(post.text && { title: post.text }),
        brand_content_toggle: false,
        brand_organic_toggle: false,
      },
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: video.size,
        chunk_size: plan.chunkSize,
        total_chunk_count: plan.chunks.length,
      },
    });

    const contentType = CONTENT_TYPES[extname(videoPath).toLowerCase()] ?? 'video/mp4';
    for (const { first, last } of plan.chunks) {
      await client.putChunk(init.upload_url, video.slice(first, last + 1), { first, last, total: video.size }, contentType);
    }

    const postId = await this.waitUntilPublished(init.publish_id);
    const username = creator.creator_username;
    return postId && username
      ? { remoteId: postId, url: `https://www.tiktok.com/@${username}/video/${postId}` }
      : { remoteId: postId ?? init.publish_id };
  }

  async verify(): Promise<string> {
    await this.refreshTokens();
    const creator = await this.deps.client.post<CreatorInfo>('post/publish/creator_info/query/');
    const privacy = (creator.privacy_level_options ?? []).join(', ');
    return `@${creator.creator_username ?? 'unknown'} (privacy options: ${privacy})`;
  }

  /** The old refresh token stops working at once, so the new one is saved before anything else. */
  private async refreshTokens(): Promise<void> {
    const { clientKey, clientSecret, refreshToken } = this.deps.credentials;
    const tokens = await this.deps.client.refreshTokens(clientKey, clientSecret, refreshToken);
    await this.deps.context.saveCredentials({ refreshToken: tokens.refreshToken });
  }

  private choosePrivacy(options: readonly string[]): string {
    const wanted = this.deps.privacyLevel;
    if (wanted) {
      if (!options.includes(wanted)) {
        throw this.deps.client.error(`privacy level ${wanted} is not allowed for this account; allowed: ${options.join(', ')}.`);
      }
      return wanted;
    }
    return options.includes(PUBLIC) ? PUBLIC : PRIVATE;
  }

  private async waitUntilPublished(publishId: string): Promise<string | undefined> {
    let postId: string | undefined;
    const done = await pollUntil(async () => {
      const status = await this.deps.client.post<StatusResponse>('post/publish/status/fetch/', { publish_id: publishId });
      if (status.status === 'FAILED') {
        throw this.deps.client.error(`publishing failed: ${status.fail_reason ?? 'unknown reason'}.`);
      }
      const [publicId] = status.publicaly_available_post_id ?? [];
      postId = publicId === undefined ? undefined : String(publicId);
      return status.status === 'PUBLISH_COMPLETE';
    }, this.deps.poll);
    if (!done) {
      throw this.deps.client.error(
        `still processing (publish id ${publishId}); it may still appear, check your profile before posting again.`,
      );
    }
    return postId;
  }
}
