import type { Command } from 'commander';
import type { ChannelStore } from './channel-store.js';
import type { CheckChannelsDeps, CheckOutcome } from './check-channels.js';
import { checkChannels } from './check-channels.js';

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
