# social-publisher

Post text, photos, videos and reels to your social media channels from one CLI, to all of them at
once or to chosen ones.

| Platform | Status | Post kinds |
|---|---|---|
| Facebook page | ready | text, photo (one or more), video, reel |
| Instagram creator/business | ready | photo (one or a carousel, public URLs only), video/reel (local file) |
| LinkedIn profile or company page | ready | text, photo (1–20), video (reels post as video) |
| TikTok | ready | video, reel (local file) |
| YouTube | ready | video, reel as Short (local file) |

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
`SOCIAL_PUBLISHER_HOME`). Keep this file private: it holds access tokens. The tool rewrites it
when a platform renews a token (TikTok does on every post), keeping it readable by you only.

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

### Instagram (creator or business account linked to a Facebook Page)

    { "id": "ig", "platform": "instagram", "name": "My Instagram",
      "credentials": { "igUserId": "<instagram account id>", "accessToken": "<page access token>" } }

Use the access token of the Facebook Page linked to the Instagram account, with `instagram_basic`,
`instagram_content_publish` and `pages_read_engagement`. Find `igUserId` with
`GET /<page-id>?fields=instagram_business_account` in Graph API Explorer.
Images must be public `https://` JPEG URLs (Instagram downloads them itself); local images fail.
Videos are uploaded from local files and published as reels. Text-only posts are skipped.

### LinkedIn (personal profile or company page)

    { "id": "li", "platform": "linkedin", "name": "My LinkedIn",
      "credentials": { "author": "urn:li:person:<id>", "accessToken": "<token>" } }

For a company page use `"author": "urn:li:organization:<id>"`. A profile token needs `w_member_social`
(product "Share on LinkedIn"; add `openid profile` to look up your id with `GET /v2/userinfo`, whose
`sub` is the `<id>`). A company page token needs `w_organization_social` (Community Management API).
Tokens last 60 days.

### TikTok

    { "id": "tt", "platform": "tiktok", "name": "My TikTok",
      "credentials": { "clientKey": "<app client key>", "clientSecret": "<app client secret>",
                       "refreshToken": "<user refresh token>" },
      "settings": { "privacyLevel": "SELF_ONLY" } }

Needs a TikTok app with the Content Posting API (Direct Post) and the `video.publish` scope, and a
refresh token from logging in to that app once. The refresh token is replaced on every post.
Until TikTok audits the app, posts can only be private: keep `"privacyLevel": "SELF_ONLY"`. Without
the setting, posts are public when the account allows it. Text and photo posts are skipped.

### YouTube

    { "id": "yt", "platform": "youtube", "name": "My channel",
      "credentials": { "clientId": "<oauth client id>", "clientSecret": "<oauth client secret>",
                       "refreshToken": "<refresh token>" },
      "settings": { "privacyStatus": "public", "categoryId": "22", "madeForKids": "false" } }

Create an OAuth client in Google Cloud with the YouTube Data API enabled and get a refresh token with
the `https://www.googleapis.com/auth/youtube.upload` scope (e.g. with Google's OAuth Playground and
your own client). Settings are optional; `privacyStatus` is `public`, `unlisted` or `private`.
The title is the first line of the text (up to 100 characters), the description the whole text.
A reel is uploaded as a normal video; YouTube makes vertical videos under 3 minutes Shorts.
Default quota: 100 uploads a day per Google Cloud project.

## Structure

    src/core/          post model, Platform and Publisher contracts
    src/features/      one folder per feature: publishing, channels
    src/platforms/     one folder per social network
    src/cli/           CLI entry point (wiring only)
    src/index.ts       library entry, to reuse the core elsewhere

Adding a network: docs/adding-a-platform.md
