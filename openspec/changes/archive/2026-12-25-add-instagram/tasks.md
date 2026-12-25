# Tasks

## 1. Shared Meta client

- [x] 1.1 Move the Graph client to `src/platforms/meta/`, add GET with the token in a header and platform-labelled errors; verify Facebook tests still pass

## 2. Instagram platform

- [x] 2.1 Read and check `igUserId` / `accessToken`; verify with unit tests
- [x] 2.2 Publish single image and carousel from public URLs, reject local images; verify requests with fake fetch
- [x] 2.3 Publish video and reel by resumable upload of the local file; verify requests and binary body with fake fetch
- [x] 2.4 Wait for containers to finish (FINISHED / ERROR / EXPIRED / time limit); verify with unit tests using an instant sleep
- [x] 2.5 Publish, then fetch the permalink (best effort); verify with unit tests
- [x] 2.6 Register the platform; verify a text post skips Instagram through `publishPost`

## 3. Docs and gates

- [x] 3.1 Document Instagram credentials and the public-URL rule in README; add the media host item to the backlog
- [x] 3.2 Run `npm run check` and `npm run build`; all green
