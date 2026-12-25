import { createInterface } from 'node:readline/promises';
import type { Command } from 'commander';
import type { ChannelStore } from './channel-store.js';
import type { CheckChannelsDeps, CheckOutcome } from './check-channels.js';
import { checkChannels } from './check-channels.js';
import { connectChannel } from './connect-channel.js';

interface ConnectOptions {
  id: string;
  name: string;
  clientId: string;
  clientSecret?: string;
  redirectUri?: string;
}

export function registerChannelsCommand(program: Command, deps: CheckChannelsDeps): void {
  const command = program.command('channels').description('Manage connected channels');

  command
    .command('list')
    .description('List connected channels')
    .action(async () => listChannels(deps.channels));

  command
    .command('check')
    .description('Check that channels can post, without posting (default: all)')
    .argument('[ids...]', 'channel ids')
    .action(async (ids: string[]) => {
      const outcomes = await checkChannels(ids, deps);
      printOutcomes(outcomes);
      if (outcomes.some((outcome) => outcome.status === 'failed')) {
        process.exitCode = 1;
      }
    });

  command
    .command('connect')
    .description('Connect an account by logging in (tiktok, youtube)')
    .argument('<platform>', 'platform id')
    .requiredOption('--id <id>', 'channel id to save it as, e.g. yt')
    .requiredOption('--name <name>', 'a name for the channel')
    .requiredOption('--client-id <id>', 'your app client id / client key')
    .option('--client-secret <secret>', 'your app client secret (asked for when left out)')
    .option('--redirect-uri <uri>', 'redirect URI registered in your app')
    .action(async (platform: string, options: ConnectOptions) => {
      const prompt = createInterface({ input: process.stdin, output: process.stdout });
      try {
        const ask = (message: string) => prompt.question(message);
        const clientSecret = options.clientSecret ?? (await ask('Client secret: '));
        const channel = await connectChannel(
          {
            platform,
            id: options.id,
            name: options.name,
            clientId: options.clientId,
            clientSecret,
            ...(options.redirectUri && { redirectUri: options.redirectUri }),
          },
          { ...deps, ask },
        );
        console.log(`Connected ${channel.platform} channel "${channel.id}". Run: social channels check ${channel.id}`);
      } finally {
        prompt.close();
      }
    });
}

async function listChannels(channels: ChannelStore): Promise<void> {
  const list = await channels.list();
  if (list.length === 0) {
    console.log('No channels connected.');
    return;
  }
  list.forEach((channel) => console.log(`${channel.id}\t${channel.platform}\t${channel.name}`));
}

function printOutcomes(outcomes: readonly CheckOutcome[]): void {
  if (outcomes.length === 0) {
    console.log('No channels connected.');
    return;
  }
  outcomes.forEach((outcome) => {
    const detail = outcome.status === 'ok' ? outcome.account : outcome.reason;
    console.log(`${outcome.status.padEnd(9)} ${outcome.channel.id}  ${detail}`);
  });
}
