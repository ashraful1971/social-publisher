# Tasks

## 1. Facebook platform

- [x] 1.1 Read and check `pageId` / `accessToken` from channel credentials; verify with unit tests for present and missing keys
- [x] 1.2 Graph client: POST form or binary, parse `{error}` into a message with code, token never in URL or message; verify with unit tests
- [x] 1.3 Publisher for text, one photo, several photos, video and reel; verify each request (host, path, fields, order) with unit tests using a fake fetch
- [x] 1.4 Export the platform with all four kinds and register it in `src/platforms/index.ts`; verify `social post` reaches it with a fake fetch in a test

## 2. Docs and gates

- [x] 2.1 Document Facebook channel credentials in README; verify by reading the example
- [x] 2.2 Run `npm run check` and `npm run build`; all green
