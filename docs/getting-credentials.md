# Getting credentials

Each channel in `~/.social-publisher/channels.json` needs credentials from the platform. TikTok and
YouTube are connected with `social channels connect`; for the others you paste a token into the file.
After adding a channel, run `social channels check <id>`: it confirms the credentials work without posting.

All apps below are your own developer apps, used only by you.

## Facebook Page

1. Create an app at developers.facebook.com (type **Business**).
2. Open **Graph API Explorer**, pick your app, and add the permissions `pages_show_list`,
   `pages_read_engagement`, `pages_manage_posts` and `publish_video`. Click **Generate Access Token**.
3. Make it long-lived: paste the token in the **Access Token Debugger**, click **Extend Access Token**.
4. In Graph API Explorer, with the long-lived token, run `GET /me/accounts`. Copy your Page's `id`
   and `access_token` (a Page token from a long-lived user token does not expire).

```json
{ "id": "fb", "platform": "facebook", "name": "My Page",
  "credentials": { "pageId": "<id>", "accessToken": "<page access_token>" } }
```

## Instagram (creator or business account)

1. Link the Instagram account to your Facebook Page (Instagram app: Settings > Account type and tools).
2. In the same Meta app, generate the Page token as above, adding `instagram_basic` and
   `instagram_content_publish`.
3. Run `GET /<page-id>?fields=instagram_business_account` in Graph API Explorer; its `id` is `igUserId`.

```json
{ "id": "ig", "platform": "instagram", "name": "My Instagram",
  "credentials": { "igUserId": "<instagram_business_account id>", "accessToken": "<page access_token>" } }
```

Images must be public `https://` JPEG URLs; videos are uploaded from local files as reels.

## LinkedIn

**Personal profile**

1. Create an app at linkedin.com/developers (it must be linked to a company page you admin).
2. Add the products **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**.
3. Use **OAuth Token Tools** in the developer portal with the scopes `openid`, `profile` and
   `w_member_social` to create a token.
4. Your id: `curl -H "Authorization: Bearer <token>" https://api.linkedin.com/v2/userinfo`; the `sub` field.

```json
{ "id": "li", "platform": "linkedin", "name": "My LinkedIn",
  "credentials": { "author": "urn:li:person:<sub>", "accessToken": "<token>" } }
```

**Company page**: request the **Community Management API** product, create a token with
`w_organization_social`, and use `"author": "urn:li:organization:<id>"` (the number in your page's admin URL).

LinkedIn tokens last 60 days. When `social channels check` reports an invalid token, create a new one
and replace `accessToken`.

## TikTok

1. Create an app at developers.tiktok.com. Add **Login Kit** and the **Content Posting API** with
   **Direct Post** enabled, and the scopes `user.info.basic` and `video.publish`.
2. In Login Kit, register an `https` redirect URI you control (it does not need to load anything).
3. While the app is in sandbox, add your TikTok account as a target user.
4. Connect:

```bash
social channels connect tiktok --id tt --name "My TikTok" --client-id <client key> --redirect-uri <https redirect URI>
```

Open the link it prints, approve, and paste the address your browser lands on. The refresh token is
then renewed and saved automatically on every post.

Until TikTok audits your app, posts can only be private. Add `"settings": { "privacyLevel": "SELF_ONLY" }`
to the channel in `channels.json`.

## YouTube

1. In Google Cloud console, create a project and enable **YouTube Data API v3**.
2. Configure the **OAuth consent screen** (External) and add your Google account as a test user.
3. Set the consent screen's publishing status to **In production**. While it is in *Testing*, Google
   refresh tokens expire after 7 days. (Google shows an "unverified app" warning; as the owner you can continue.)
4. Create **Credentials > OAuth client ID** of type **Desktop app**.
5. Connect:

```bash
social channels connect youtube --id yt --name "My channel" --client-id <client id>
```

Open the link, approve, and paste the address your browser lands on (`http://127.0.0.1:8085/?code=...`;
the page itself will not load). Optional settings: `privacyStatus` (`public`, `unlisted`, `private`),
`categoryId`, `madeForKids`.
