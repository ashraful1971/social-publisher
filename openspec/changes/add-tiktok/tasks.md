# Tasks

## 1. Save renewed credentials (core)

- [x] 1.1 Add `Channel.settings`, `PublisherContext.saveCredentials`, `ChannelStore.saveCredentials`; verify typecheck and existing tests
- [x] 1.2 JSON store: merge, serialise writes, atomic replace, mode 0600, read settings; verify with unit tests incl. two parallel saves
- [x] 1.3 `publishPost` passes a context that saves to the store; verify with a unit test

## 2. TikTok platform

- [ ] 2.1 Credentials and token refresh that saves the new refresh token; verify with unit tests
- [ ] 2.2 Creator info and privacy level choice; verify with unit tests
- [ ] 2.3 Chunk plan and upload with Content-Range; verify chunk math and requests with unit tests
- [ ] 2.4 Poll status until PUBLISH_COMPLETE / FAILED / time limit, build link; verify with unit tests
- [ ] 2.5 Register the platform; verify through `publishPost` that the rotated token reaches the store

## 3. Docs and gates

- [ ] 3.1 Document TikTok credentials, settings and the private-only limit in README; update backlog
- [ ] 3.2 Run `npm run check` and `npm run build`; all green
