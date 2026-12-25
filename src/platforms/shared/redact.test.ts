import { describe, expect, it } from 'vitest';
import { redactSecrets } from './redact.js';

describe('redactSecrets', () => {
  it('replaces every occurrence of each secret', () => {
    expect(redactSecrets('token abcdefgh1 and abcdefgh1, secret zyxwvuts', ['abcdefgh1', 'zyxwvuts'])).toBe('token *** and ***, secret ***');
  });

  it('ignores values too short to be secrets', () => {
    expect(redactSecrets('Client key or secret is incorrect.', ['s', 'r', ''])).toBe('Client key or secret is incorrect.');
  });
});
