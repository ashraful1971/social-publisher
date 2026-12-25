import { describe, expect, it } from 'vitest';
import { createPost, InvalidPostError } from './post.js';

describe('createPost', () => {
  it('trims the text', () => {
    expect(createPost({ kind: 'text', text: '  hi  ', mediaPaths: [] })).toEqual({ kind: 'text', text: 'hi', mediaPaths: [] });
  });

  it.each([
    [{ kind: 'text', text: ' ', mediaPaths: [] }, 'needs text'],
    [{ kind: 'text', text: 'hi', mediaPaths: ['a.jpg'] }, 'cannot have media'],
    [{ kind: 'photo', mediaPaths: [] }, 'at least one image'],
    [{ kind: 'video', mediaPaths: [] }, 'exactly one video'],
    [{ kind: 'reel', mediaPaths: ['a.mp4', 'b.mp4'] }, 'exactly one video'],
  ] as const)('rejects %o', (post, message) => {
    expect(() => createPost(post)).toThrow(InvalidPostError);
    expect(() => createPost(post)).toThrow(message);
  });
});
