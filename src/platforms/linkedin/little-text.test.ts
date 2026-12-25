import { describe, expect, it } from 'vitest';
import { toLittleText } from './little-text.js';

describe('toLittleText', () => {
  it('leaves plain text as it is', () => {
    expect(toLittleText('Hello world. Done!')).toBe('Hello world. Done!');
  });

  it('escapes every reserved character', () => {
    expect(toLittleText('a|b{c}d@e[f]g(h)i<j>k\\l*m_n~o')).toBe(
      'a\\|b\\{c\\}d\\@e\\[f\\]g\\(h\\)i\\<j\\>k\\\\l\\*m\\_n\\~o',
    );
  });

  it('turns #words into hashtags at the start and after spaces', () => {
    expect(toLittleText('#launch day (finally) #new_stuff')).toBe(
      '{hashtag|\\#|launch} day \\(finally\\) {hashtag|\\#|new\\_stuff}',
    );
  });

  it('escapes a # that is not a hashtag', () => {
    expect(toLittleText('issue#12 and # alone')).toBe('issue\\#12 and \\# alone');
  });

  it('supports non-Latin hashtags', () => {
    expect(toLittleText('#বাংলা')).toBe('{hashtag|\\#|বাংলা}');
  });
});
