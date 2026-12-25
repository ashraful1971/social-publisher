import type { Command } from 'commander';
import type { Post, PostKind } from '../../core/index.js';
import { createPost } from '../../core/index.js';
import type { PublishOutcome, PublishPostDeps } from './publish-post.js';
import { publishPost } from './publish-post.js';

interface PostOptions {
  photo?: string[];
  video?: string;
  reel?: string;
  to?: string;
}

export function registerPostCommand(program: Command, deps: PublishPostDeps): void {
  program
    .command('post')
    .description('Publish a post to all connected channels, or only to those given with --to')
    .argument('[text]', 'post text or caption')
    .option('--photo <paths...>', 'one or more images')
    .option('--video <path>', 'a video')
    .option('--reel <path>', 'a short vertical video (reel / short)')
    .option('--to <ids>', 'comma-separated channel ids (default: all)')
    .action(async (text: string | undefined, options: PostOptions) => {
      const outcomes = await publishPost(toPost(text, options), parseChannelIds(options.to), deps);
      printOutcomes(outcomes);
      if (outcomes.some((outcome) => outcome.status === 'failed')) {
        process.exitCode = 1;
      }
    });
}

function toPost(text: string | undefined, options: PostOptions): Post {
  const [kind, mediaPaths] = kindAndMedia(options);
  return createPost(text === undefined ? { kind, mediaPaths } : { kind, text, mediaPaths });
}

function kindAndMedia(options: PostOptions): [PostKind, string[]] {
  if (options.reel) return ['reel', [options.reel]];
  if (options.video) return ['video', [options.video]];
  if (options.photo) return ['photo', options.photo];
  return ['text', []];
}

function parseChannelIds(to: string | undefined): string[] {
  return (to ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function printOutcomes(outcomes: readonly PublishOutcome[]): void {
  if (outcomes.length === 0) {
    console.log('No channels connected.');
    return;
  }
  outcomes.forEach((outcome) => {
    const detail = outcome.status === 'published' ? (outcome.url ?? '') : outcome.reason;
    console.log(`${outcome.status.padEnd(9)} ${outcome.channel.id}  ${detail}`.trimEnd());
  });
}
