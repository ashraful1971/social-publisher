# social-publisher

Post text, photos, videos and reels to your social media channels from one CLI, to all of them at
once or to chosen ones.

| Platform | Status | Post kinds |
|---|---|---|
| Facebook page | ready | text, photo (one or more), video, reel |
| Instagram creator, LinkedIn, TikTok, YouTube | planned (`backlog.md`) | |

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

### Facebook page

    { "id": "fb", "platform": "facebook", "name": "My Page",
      "credentials": { "pageId": "<page id>", "accessToken": "<page access token>" } }

The Page access token needs `pages_manage_posts`, `pages_read_engagement` and `pages_show_list`
(plus `publish_video` for videos). Get one from Graph API Explorer: pick your app, add those
permissions, choose your Page under "User or Page", then exchange it for a long-lived token.
Reels must be 3 to 90 seconds, 9:16; Facebook allows 30 API reels per Page per 24 hours.

## Structure

    src/core/          post model, Platform and Publisher contracts
    src/features/      one folder per feature: publishing, channels
    src/platforms/     one folder per social network
    src/cli/           CLI entry point (wiring only)
    src/index.ts       library entry, to reuse the core elsewhere

Adding a network: docs/adding-a-platform.md
