import { describe, expect, it } from 'vitest';
import { buildVideoMetadata } from './video-metadata.js';

describe('buildVideoMetadata', () => {
  it('uses the first line as title and the whole text as description', () => {
    expect(buildVideoMetadata('My trip\nDay one in the hills.', '/v.mp4')).toEqual({
      snippet: { title: 'My trip', description: 'My trip\nDay one in the hills.' },
      status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
    });
  });

  it('cuts the title to 100 characters, never inside a character', () => {
    const line = 'অ'.repeat(120);
    const { snippet } = buildVideoMetadata(line, '/v.mp4');
    expect([...snippet.title]).toHaveLength(100);
    expect(snippet.description).toBe(line);
  });

  it('cuts the description to 5000 characters', () => {
    expect([...buildVideoMetadata('x'.repeat(6000), '/v.mp4').snippet.description]).toHaveLength(5000);
  });

  it('replaces < and >, which YouTube rejects', () => {
    expect(buildVideoMetadata('a <b> c', '/v.mp4').snippet).toMatchObject({ title: 'a ‹b› c', description: 'a ‹b› c' });
  });

  it('uses the file name as title when there is no text', () => {
    expect(buildVideoMetadata(undefined, '/videos/summer-recap.mp4').snippet).toEqual({ title: 'summer-recap', description: '' });
  });

  it('takes privacy, category and made-for-kids from settings', () => {
    expect(buildVideoMetadata('Hi', '/v.mp4', { privacyStatus: 'unlisted', categoryId: '22', madeForKids: 'true' })).toEqual({
      snippet: { title: 'Hi', description: 'Hi', categoryId: '22' },
      status: { privacyStatus: 'unlisted', selfDeclaredMadeForKids: true },
    });
  });

  it('rejects an unknown privacy status', () => {
    expect(() => buildVideoMetadata('Hi', '/v.mp4', { privacyStatus: 'friends' })).toThrow(
      'YouTube: privacyStatus must be one of public, unlisted, private, not "friends".',
    );
  });
});
