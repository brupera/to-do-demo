# to-do-demo

## What this is
A small to-do web app where users create, complete and delete tasks.
It exists to demonstrate the AI-native SDLC kit end to end. Details in docs/system/overview.md.

## Commands
No code exists yet. These are proposed; confirm them when the app is scaffolded, then remove the `(proposed)` marks.
- Install: `npm ci` (proposed)
- Build: `npm run build` (proposed)
- Test all: `npm test` (proposed)
- Test one file: `npm test -- <path>` (proposed)
- Lint: `npm run lint` (proposed)
- Format: `npm run format` (proposed)

Install Prettier and ESLint at the repo root: the stack-angular-node plugin runs them from there after each edit.

## How we work
- Jira project key: TODO
- Every change has a folder docs/changes/<JIRA-KEY>-<slug>/ with intent.md, spec.md and plan.md.
- No code before plan.md is approved. Write failing tests first.
- Branch name: <JIRA-KEY>-<slug>. Commit and MR titles start with the Jira key.
- Never push to main. Never edit .env files, keys or CI files.
- Update docs/system/ when a change alters how the system works.

## Architecture
- Angular frontend and Node.js backend.
- TODO: modules, where business logic lives, how the frontend talks to the backend, the database.

## Known mistakes
Add one line each time Claude repeats an error.
