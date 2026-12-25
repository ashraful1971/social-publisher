import { describe, expect, it } from 'vitest';
import { planChunks } from './chunk-plan.js';

describe('planChunks', () => {
  it('sends a file up to the single-chunk limit in one chunk', () => {
    expect(planChunks(4_194_304)).toEqual({ chunkSize: 4_194_304, chunks: [{ first: 0, last: 4_194_303 }] });
  });

  it("matches TikTok's documented example: the last chunk takes the remainder", () => {
    const plan = planChunks(50_000_123, { singleChunkMax: 1_000, chunkSize: 10_000_000 });

    expect(plan.chunkSize).toBe(10_000_000);
    expect(plan.chunks).toHaveLength(5);
    expect(plan.chunks[4]).toEqual({ first: 40_000_000, last: 50_000_122 });
  });

  it('uses 10 MB chunks above 64 MB', () => {
    const plan = planChunks(100_000_005);
    expect(plan.chunks).toHaveLength(10);
    expect(plan.chunks.at(-1)).toEqual({ first: 90_000_000, last: 100_000_004 });
  });
});
