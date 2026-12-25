export type PostKind = 'text' | 'photo' | 'video' | 'reel';

export interface Post {
  readonly kind: PostKind;
  readonly text?: string;
  /** Local file paths: images for a photo post, one video for a video or reel. */
  readonly mediaPaths: readonly string[];
}

export class InvalidPostError extends Error {
  override readonly name = 'InvalidPostError';
}

export function createPost(post: Post): Post {
  const text = post.text?.trim();
  const mediaCount = post.mediaPaths.length;

  if (post.kind === 'text' && !text) {
    throw new InvalidPostError('A text post needs text.');
  }
  if (post.kind === 'text' && mediaCount > 0) {
    throw new InvalidPostError('A text post cannot have media.');
  }
  if (post.kind === 'photo' && mediaCount === 0) {
    throw new InvalidPostError('A photo post needs at least one image.');
  }
  if ((post.kind === 'video' || post.kind === 'reel') && mediaCount !== 1) {
    throw new InvalidPostError(`A ${post.kind} post needs exactly one video.`);
  }

  return text ? { ...post, text } : { kind: post.kind, mediaPaths: post.mediaPaths };
}
