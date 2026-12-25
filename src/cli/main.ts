#!/usr/bin/env node
import { Command } from 'commander';
import { PlatformRegistry } from '../core/index.js';
import { loadConfig } from '../config.js';
import { JsonFileChannelStore, registerChannelsCommand } from '../features/channels/index.js';
import { registerPostCommand } from '../features/publishing/index.js';
import { installedPlatforms } from '../platforms/index.js';

const config = loadConfig();
const channels = new JsonFileChannelStore(config.channelsFile);
const platforms = new PlatformRegistry(installedPlatforms);

const program = new Command()
  .name('social')
  .description('Post to your social media channels from one place')
  .showHelpAfterError();

registerChannelsCommand(program, { channels, platforms });
registerPostCommand(program, { channels, platforms });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
