# to-do-demo

## What this is

A small to-do web app where users create, complete and delete tasks.
It exists to demonstrate the AI-native SDLC kit end to end. Details in docs/system/overview.md.

## Commands

Run from the repo root.

- Install: `npm ci`
- Build: `npm run build`
- Test all: `npm test`
- Test one file: `npm test -- <path>` (path from the repo root, such as `server/test/app.test.ts`)
- End-to-end tests: `npm run e2e` (needs ports 3000 and 4200 free, and `npx playwright install chromium` once)
- Lint: `npm run lint`
- Format: `npm run format`
- Add packages with npm 11.21 or later; see README.md.

## How we work

- Jira project key: TODO
- Every change has a folder docs/changes/<JIRA-KEY>-<slug>/ with intent.md, spec.md and plan.md.
- No code before plan.md is approved. Write failing tests first.
- Branch name: <JIRA-KEY>-<slug>. Commit and MR titles start with the Jira key.
- Never push to main. Never edit .env files, keys or CI files.
- Update docs/system/ when a change alters how the system works.

## Architecture

- npm workspaces: `server` is the Express and TypeScript API, `client` is the Angular app.
- `server/src/app.ts` builds the app; `index.ts` checks settings, connects to MongoDB and starts it.
- Shared code is in `config/`, `lib/` and `middleware/`. Each feature gets its own folder under `modules/`.
- In `client/src/app`, shared code is in `core/` and each feature gets its own folder under `features/`. Colours and spacing come from the variables in `client/src/styles/_theme.scss`.
- Protect API routes with `requireAuth` and pages with `authGuard`.
- The client calls the API over HTTP with JSON. Every error body is `{ message }`.
- MongoDB through Mongoose.

## Known mistakes

Add one line each time Claude repeats an error.
