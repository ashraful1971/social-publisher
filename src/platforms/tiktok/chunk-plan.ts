export interface ChunkRules {
  /** Files up to this size go in one chunk. */
  readonly singleChunkMax: number;
  /** Chunk size for larger files; TikTok allows 5 MB to 64 MB. */
  readonly chunkSize: number;
}

export const TIKTOK_CHUNK_RULES: ChunkRules = { singleChunkMax: 64_000_000, chunkSize: 10_000_000 };

export interface ChunkPlan {
  readonly chunkSize: number;
  readonly chunks: readonly { first: number; last: number }[];
}

/** Splits a file as TikTok requires: count = floor(size / chunk size), the last chunk takes the rest. */
export function planChunks(size: number, rules: ChunkRules = TIKTOK_CHUNK_RULES): ChunkPlan {
  if (size <= rules.singleChunkMax) {
    return { chunkSize: size, chunks: [{ first: 0, last: size - 1 }] };
  }
  const count = Math.floor(size / rules.chunkSize);
  const chunks = Array.from({ length: count }, (_, index) => ({
    first: index * rules.chunkSize,
    last: index === count - 1 ? size - 1 : (index + 1) * rules.chunkSize - 1,
  }));
  return { chunkSize: rules.chunkSize, chunks };
}
