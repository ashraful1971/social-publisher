# Tasks

## 1. No partial posts

- [ ] 1.1 Check local media files before publishing; verify with unit tests (missing file posts nowhere; URLs skipped) and a CLI run

## 2. Check channels

- [ ] 2.1 `Publisher.verify?`, shared publisher context, `checkChannels` use case and `channels check` command; verify with unit tests
- [ ] 2.2 `verify` for Facebook, Instagram, LinkedIn, TikTok, YouTube; verify requests with fake fetch

## 3. Connect by OAuth login

- [ ] 3.1 `AccountConnector`, `ChannelStore.saveChannel`, `connectChannel` use case and `channels connect` command; verify with unit tests (state check, error, save)
- [ ] 3.2 TikTok and YouTube connectors; verify URLs and code exchange with unit tests

## 4. Ready to install

- [ ] 4.1 Package contents and `prepare`; verify with `npm pack --dry-run` and `npm link` then `social --help`
- [ ] 4.2 CI workflow running check and build; verify the YAML runs the same commands as locally
- [ ] 4.3 `docs/getting-credentials.md` and README install section; verify each platform has steps
- [ ] 4.4 Run `npm run check` and `npm run build`; all green
