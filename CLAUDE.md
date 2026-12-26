# social-publisher

CLI to post text, photos, videos and reels to my own social channels (Facebook page, Instagram,
LinkedIn, TikTok, YouTube), to all of them at once or to chosen ones. Runs locally or on a server.

## Commands
- Run: `npm run dev -- <args>` (e.g. `npm run dev -- post "Hello" --to fb`)
- Test: `npm test`
- Lint: `npm run lint` · Typecheck: `npm run typecheck` · All three: `npm run check`
- Build: `npm run build` (then `node dist/cli/main.js`)

## Architecture (keep it)
- `src/core/`: post model and the `Platform` / `Publisher` contracts. Imports nothing else in src.
- `src/features/<feature>/`: one folder per feature (use case, its CLI command, its tests). No feature imports a platform.
- `src/platforms/<name>/`: one self-contained folder per network; registered in `src/platforms/index.ts`.
  Code shared by one vendor's platforms goes in a vendor folder (`src/platforms/meta/`).
- `src/cli/main.ts`: the only place that wires things together. Future REST/MCP/UI get their own entry, reusing features.
- `src/index.ts`: library exports for reuse in other projects.

## Always
- Never print, log or commit credentials or tokens. `channels.json` lives in `data/`, which is gitignored; never commit it.
- Platform tests mock HTTP; never call a real API in tests.
- Never post to a real account unless I ask in that task.

## High risk (plan + my review)
- Credential storage and OAuth flows
- Anything that publishes or deletes on a real account
- Changes to the core contracts in `src/core/`

## Read only when needed
- Adding a platform: docs/adding-a-platform.md
- Getting credentials per platform: docs/getting-credentials.md
- Specs: openspec/specs/
- Backlog: backlog.md
