import type { Command } from 'commander';
import type { ChannelStore } from './channel-store.js';

export function registerChannelsCommand(program: Command, channels: ChannelStore): void {
  const command = program.command('channels').description('Manage connected channels');

  command
    .command('list')
    .description('List connected channels')
    .action(async () => {
      const list = await channels.list();
      if (list.length === 0) {
        console.log('No channels connected.');
        return;
      }
      list.forEach((channel) => console.log(`${channel.id}\t${channel.platform}\t${channel.name}`));
    });
}
