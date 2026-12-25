import type { Post, Publisher, PublishReceipt } from '../../core/index.js';
import type { LinkedInClient } from './linkedin-client.js';
import { LinkedInApiError } from './linkedin-client.js';
import { toLittleText } from './little-text.js';
import type { LinkedInMediaUploader } from './media-uploader.js';

const HTTP_FORBIDDEN = 403;

type PostContent = { media: { id: string } } | { multiImage: { images: { id: string }[] } };

export class LinkedInPublisher implements Publisher {
  constructor(
    private readonly client: LinkedInClient,
    private readonly author: string,
    private readonly uploader: LinkedInMediaUploader,
  ) {}

  async publish(post: Post): Promise<PublishReceipt> {
    const content = await this.content(post);
    const { headers } = await this.client.post('posts', {
      author: this.author,
      commentary: toLittleText(post.text ?? ''),
      visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
      ...(content && { content }),
    });
    const postUrn = headers.get('x-restli-id');
    if (!postUrn) {
      throw this.client.error('the post was created but LinkedIn returned no post id.');
    }
    return { remoteId: postUrn, url: `https://www.linkedin.com/feed/update/${postUrn}/` };
  }

  /** A token without the `profile` scope cannot read the member, but a 403 still proves it is valid. */
  async verify(): Promise<string> {
    try {
      const { data } = await this.client.userInfo<{ name?: string }>();
      return `${data.name ?? 'token valid'}, posting as ${this.author}`;
    } catch (error) {
      if (error instanceof LinkedInApiError && error.status === HTTP_FORBIDDEN) {
        return `token valid (profile not readable), posting as ${this.author}`;
      }
      throw error;
    }
  }

  private async content(post: Post): Promise<PostContent | undefined> {
    switch (post.kind) {
      case 'text':
        return undefined;
      case 'photo':
        return this.imageContent(post.mediaPaths);
      case 'video':
      case 'reel':
        return { media: { id: await this.uploader.uploadVideo(post.mediaPaths[0] as string) } };
    }
  }

  private async imageContent(paths: readonly string[]): Promise<PostContent> {
    const ids: string[] = [];
    for (const path of paths) {
      ids.push(await this.uploader.uploadImage(path));
    }
    return ids.length === 1 ? { media: { id: ids[0] as string } } : { multiImage: { images: ids.map((id) => ({ id })) } };
  }
}
