# Adding a platform

1. Create `src/platforms/<name>/` with:
   - `index.ts`: exports the `Platform` (`id`, `capabilities.kinds`, `createPublisher(channel)`)
   - `<name>-publisher.ts`: talks to the network's API using `channel.credentials`
   - `<name>-publisher.test.ts`: HTTP mocked, no real calls
   - auth or API helpers only this platform needs stay in this folder
2. Add the platform to `installedPlatforms` in `src/platforms/index.ts`.
3. Optional: `verify()` on the publisher (used by `social channels check`) and a `connector` on the
   platform for OAuth login (used by `social channels connect`).
4. Document its credentials in `docs/getting-credentials.md`.

Core and features must not change to add a platform. If they need to, that is a contract change: plan it first.
