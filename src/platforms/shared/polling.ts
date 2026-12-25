export interface PollOptions {
  readonly intervalMs: number;
  readonly timeoutMs: number;
  readonly sleep: (ms: number) => Promise<void>;
}

export const DEFAULT_POLL_OPTIONS: PollOptions = {
  intervalMs: 5_000,
  timeoutMs: 5 * 60_000,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/**
 * Calls `isDone` until it returns true, waiting between calls. `isDone` throws to stop with an error.
 * Returns false when the time limit is reached.
 */
export async function pollUntil(isDone: () => Promise<boolean>, options: PollOptions): Promise<boolean> {
  for (let waited = 0; waited <= options.timeoutMs; waited += options.intervalMs) {
    if (await isDone()) {
      return true;
    }
    await options.sleep(options.intervalMs);
  }
  return false;
}
