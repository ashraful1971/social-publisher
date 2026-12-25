# social-publisher

Post text, photos, videos and reels to your social media channels from one CLI, to all of them at
once or to chosen ones.

Platforms planned: Facebook page, Instagram creator, LinkedIn, TikTok, YouTube.
None is implemented yet; see `backlog.md`.

## Use

    npm install
    npm run build
    node dist/cli/main.js channels list
    node dist/cli/main.js post "Hello"                         # every connected channel
    node dist/cli/main.js post "Caption" --photo a.jpg b.jpg --to fb,ig
    node dist/cli/main.js post "Caption" --reel clip.mp4

Put the text before `--photo`, which takes every path that follows it.

## Channels

Connected channels live in `~/.social-publisher/channels.json` (change the folder with
`SOCIAL_PUBLISHER_HOME`). Keep this file private: it holds access tokens.

    {
      "channels": [
        { "id": "fb", "platform": "facebook", "name": "My Page", "credentials": { "...": "..." } }
      ]
    }

## Structure

    src/core/          post model, Platform and Publisher contracts
    src/features/      one folder per feature: publishing, channels
    src/platforms/     one folder per social network
    src/cli/           CLI entry point (wiring only)
    src/index.ts       library entry, to reuse the core elsewhere

Adding a network: docs/adding-a-platform.md
