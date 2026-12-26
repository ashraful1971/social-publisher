# social-publisher

Post text, photos, videos and reels to your own social media channels from one CLI: to all of them at
once or to the ones you choose. Runs on your computer or a server.

| Platform | Post kinds |
|---|---|
| Facebook Page | text, photo (one or more), video, reel |
| Instagram creator/business | photo (one or a carousel, public URLs only), video and reel as reel |
| LinkedIn profile or company page | text, photo (1–20), video (reel posts as video) |
| TikTok | video, reel |
| YouTube | video, reel as Short |

A post kind a platform does not support is skipped for that channel.

## Install

Requires Node.js 22 or newer.

```bash
git clone https://github.com/ashraful1971/social-publisher.git
cd social-publisher
npm install
npm link
```

`npm install` also builds the CLI; `npm link` makes the `social` command available.

## Set up channels

Channels live in `data/channels.json` inside this project folder, which git ignores (change the folder with
`SOCIAL_PUBLISHER_HOME`). `git clean -x` deletes it.
Follow **docs/getting-credentials.md** for each platform. In short:

```bash
social channels connect youtube --id yt --name "My channel" --client-id <id>   # TikTok works the same way
social channels list
social channels check          # verifies every channel's credentials, without posting
```

Facebook, Instagram and LinkedIn tokens are pasted into `channels.json` by hand (the guide shows how).
Keep the file private: it holds tokens. The tool keeps it readable by you only and rewrites it when a
platform renews a token.

## Post

```bash
social post "Hello everyone"                                   # every channel
social post "New video" --video clip.mp4 --to yt,fb            # chosen channels
social post "Short one" --reel short.mp4                       # reel / short
social post "Trip" --photo a.jpg b.jpg --to fb,li              # several photos
social post "Trip" --photo https://cdn.example.com/a.jpg --to ig
```

Put the text before `--photo`, which takes every path after it. Local files are checked first: if one
is missing, nothing is posted. Each channel then reports `published` (with a link), `skipped` or
`failed` (with the reason); the command exits with code 1 if any channel failed.

## Use as a library

```ts
import { installedPlatforms, JsonFileChannelStore, PlatformRegistry, createPost, publishPost } from 'social-publisher';
```

## Develop

`npm run dev -- <args>` runs from source; `npm run check` runs typecheck, lint and tests. Structure and
rules: `CLAUDE.md`. Adding a network: `docs/adding-a-platform.md`.
