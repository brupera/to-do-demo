# Plan: Starter app with sign up, sign in and a modern theme

Spec: ./spec.md · Status: Approved · Approved by: Bhagwantsingh Rupera

## Decisions to approve
1. **Four merge requests, not one.** The change creates about 70 files, so it is split into parts that each build and pass tests. Run `/sdlc-core:implement` once per part, merging each before starting the next.

   | Part | Branch | Delivers | ACs |
   | --- | --- | --- | --- |
   | 1 | `TODO-1-auth-starter-scaffold` (current) | Workspace and server foundation | AC-9, AC-12, AC-11 (errors and request IDs) |
   | 2 | `TODO-1-auth-api` | Register, login, me | AC-1 to AC-8, AC-10, AC-11 (completed) |
   | 3 | `TODO-1-client-foundation` | Angular app, theme, auth service, interceptor, guard | AC-18; unit tests for AC-16, AC-17 |
   | 4 | `TODO-1-auth-pages` | Pages, end-to-end tests, final README | AC-13 to AC-17, AC-19 to AC-25 |

2. **Angular 21 LTS, not 22.** Angular 22 needs Node 24.15 or later and this machine has 24.2.0. Angular 21 supports it and meets "17+". It requires TypeScript 5.9 and Vitest 4, so both are pinned to those versions across the repo.
3. **Supporting packages not listed in the spec**, all development only: `typescript`, `tsx` (runs the server in development), `vitest` (the unit test runner), `jsdom` (Angular tests), `typescript-eslint`, `angular-eslint` and `@types/*`. `.env` is loaded by Node itself, so `dotenv` is not needed.

## Files to change
`package-lock.json` is generated and updated in every part.

### Part 1: workspace and server foundation
| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `package.json` | New: workspaces, root scripts, Prettier config | NFR-9 |
| `.gitignore`, `.gitattributes`, `.prettierignore` | New: ignore `.env` and build output; LF line endings; keep Prettier off `docs/changes/` | NFR-9 |
| `eslint.config.mjs` | New: TypeScript lint rules | NFR-9 |
| `scripts/test.mjs` | New: runs all tests, or sends one path to the right workspace | NFR-9 |
| `server/package.json`, `server/tsconfig.json`, `server/vitest.config.ts` | New: server setup | NFR-9 |
| `server/.env.example` | New: PORT, MONGO_URI, and an empty JWT_SECRET with a command to generate one | FR-14 |
| `server/src/config/env.ts` | New: validate settings at startup | NFR-6, AC-12 |
| `server/src/lib/logger.ts` | New: JSON logs, email masking | NFR-4, AC-11 |
| `server/src/middleware/request-id.ts`, `error-handler.ts` | New: `X-Request-Id`; 404, 400 and 500 as `{ message }` | FR-5, NFR-5, AC-11 |
| `server/src/app.ts` | New: `createApp(options)` with CORS and JSON parsing | FR-6, AC-9 |
| `server/src/index.ts` | New: check settings, connect to MongoDB, listen | NFR-6 |
| `server/test/app.test.ts`, `env.test.ts` | New tests | AC-9, AC-11, AC-12 |
| `README.md` | New: server setup and run steps | FR-14 |
| `CLAUDE.md`, `docs/system/overview.md` | Confirm commands; describe the server | NFR-9 |

### Part 2: auth API
| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `server/src/modules/auth/user.model.ts` | New: schema, unique email index, hidden hash | FR-1, NFR-1 |
| `server/src/modules/auth/auth.schemas.ts` | New: strict zod schemas | FR-5, AC-8 |
| `server/src/modules/auth/token.ts` | New: sign and verify HS256, 1 hour | FR-2, FR-3 |
| `server/src/modules/auth/auth.service.ts` | New: register, login, equal bcrypt work, audit logs | FR-1, FR-2, NFR-1, NFR-2, NFR-4 |
| `server/src/modules/auth/auth.controller.ts`, `auth.routes.ts` | New: the three endpoints | FR-1 to FR-3 |
| `server/src/middleware/require-auth.ts` | New: reusable token check | FR-3, FR-4, AC-6, AC-7 |
| `server/src/middleware/validate.ts` | New: apply a schema, return 400 | FR-5, AC-8 |
| `server/src/middleware/rate-limit.ts` | New: 10 login and 5 register requests per 15 minutes | NFR-3, AC-10 |
| `server/src/app.ts` | Mount auth routes; accept limits as an option | FR-1 to FR-3 |
| `server/test/helpers.ts` | New: in-memory MongoDB, fresh app per test | All in part |
| `server/test/register.test.ts`, `login.test.ts`, `me.test.ts`, `auth-work.test.ts`, `rate-limit.test.ts`, `audit-log.test.ts` | New tests | AC-1 to AC-8, AC-10, AC-11 |
| `docs/system/overview.md` | Auth flow and `users` collection | Living docs |
| `server/package.json` | Add the approved auth and test packages (added 2026-12-15) | FR-1 to FR-3, NFR-3 |
| `server/src/index.ts` | Pass JWT_SECRET to the app; build the unique index before listening (added 2026-12-15) | FR-1, FR-2 |
| `server/test/app.test.ts` | Give the app a test secret; no assertion changes (added 2026-12-15) | Keeps part 1 tests running |
| `README.md` | Describe the endpoints (added 2026-12-15) | FR-14 |

### Part 3: client foundation and theme
| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `client/package.json`, `client/angular.json`, `client/tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json` | New: Angular setup | NFR-9 |
| `client/src/index.html`, `main.ts`, `styles.scss` | New: entry point, Inter font, saved theme applied before first paint | FR-13 |
| `client/src/styles/_theme.scss`, `_forms.scss` | New: light/dark variables; card, input and button styles | FR-13, NFR-7, NFR-8 |
| `client/src/environments/environment.ts` | New: API base URL | FR-11 |
| `client/src/app/app.ts`, `app.config.ts`, `app.routes.ts` | New: shell with toggle, providers, empty route list | FR-10, FR-13 |
| `client/src/app/core/theme/theme.service.ts`, `theme-toggle.ts` | New: follow the device, remember the override | FR-13 |
| `client/src/app/core/auth/auth.service.ts`, `auth.interceptor.ts`, `auth.guard.ts` | New: auth calls, token storage, Bearer header, rejected-token handling, guard | FR-8 to FR-11 |
| `*.spec.ts` beside the theme service and the three auth files | New tests | AC-16, AC-17, AC-18, FR-13 |
| `package.json`, `eslint.config.mjs`, `scripts/test.mjs` | Add the client | NFR-9 |

### Part 4: pages and end-to-end tests
| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `client/src/app/features/auth/sign-up/sign-up.ts`, `.html` | New page | FR-7, FR-12 |
| `client/src/app/features/auth/sign-in/sign-in.ts`, `.html` | New page | FR-8, FR-12 |
| `client/src/app/features/auth/password-field.ts`, `validators.ts` | New: show/hide field; password match and 72-byte checks | FR-12, AC-19, AC-21 |
| `client/src/app/features/home/home.ts` | New: welcome and Logout | FR-9 |
| `client/src/app/app.routes.ts` | Add pages, guard and redirects | FR-10 |
| `sign-up.spec.ts`, `sign-in.spec.ts`, `password-field.spec.ts` beside their sources | New tests | AC-19 to AC-21 |
| `playwright.config.ts`, `e2e/server.ts` | New: start the client and an API on in-memory MongoDB, with raised rate limits | AC-13 to AC-24 |
| `e2e/auth.spec.ts`, `e2e/theme.spec.ts`, `e2e/accessibility.spec.ts` | New tests | AC-13 to AC-17, AC-19 to AC-24 |
| `package.json`, `scripts/test.mjs` | Add `npm run e2e` | NFR-9 |
| `README.md`, `CLAUDE.md`, `docs/system/overview.md` | Full setup steps, folder tree, final architecture | FR-14, AC-25 |

## Order of work
Commit after each step.

**Part 1**
1. Add the workspace and tool setup, so tests can run.
2. Write failing tests for AC-9, AC-11 (errors and request IDs) and AC-12.
3. Build settings, logger, request ID, error handler, app, then startup.
4. Write the README server steps; update `CLAUDE.md` and the overview.

**Part 2**
1. Write failing tests for AC-1 to AC-8, AC-10 and AC-11.
2. Build the user model, schemas and validation, then register.
3. Build tokens and login, then `requireAuth` and `/me`.
4. Add rate limits and audit logs; update the overview.

**Part 3**
1. Add the Angular setup with an empty shell.
2. Write failing tests for AC-16 to AC-18 and the theme service.
3. Build the auth service, interceptor and guard.
4. Build the theme variables, form styles, service and toggle.

**Part 4**
1. Write failing unit tests for AC-19 to AC-21 and end-to-end tests for AC-13 to AC-17 and AC-19 to AC-24.
2. Build the password field and validators, then sign up, sign in, home and routes.
3. Fix accessibility and layout problems the tests find.
4. Finish the docs, then check AC-25 from a fresh clone.

## Risks and rollback
- **Setup comes before tests** in parts 1 and 3, because there is no test runner yet. It contains no feature behaviour.
- **MongoDB is not running here.** Docker is installed but stopped. Automated tests use in-memory MongoDB, which downloads a MongoDB binary on first run. Running the app by hand needs Docker started or another MongoDB.
- **Rate limits would break end-to-end tests**, which register many users from one address. `e2e/server.ts` passes higher limits in code. The real server has no setting to raise them, and AC-10 tests the real values.
- **Automated scans cannot judge text contrast over gradients and glass.** Contrast is also checked by hand in both themes.
- **The secret-blocking hook rejects realistic test passwords.** Tests use obvious placeholders starting with `your-`.
- **End-to-end tests need ports 3000 and 4200 free**, because CORS allows only port 4200.
- **No remote exists yet.** Merge requests cannot be opened until one is added and `main` is pushed. The setup branch `TODO-sdlc-init` must merge before part 1.
- **Rollback:** revert the merge requests in reverse order. There is no existing data or public API to restore; a local database can simply be dropped.

## Proof it works
Run from the repo root after each part. These scripts do not exist yet; part 1 creates them, and part 4 adds `e2e`.

| Command | Expected result |
| --- | --- |
| `npm ci` | Installs with no Node version errors |
| `npm audit --audit-level=critical` | No critical vulnerabilities; any high ones are listed in the merge request |
| `npm run lint` | No errors |
| `npm run build` | Every workspace builds |
| `npm test` | All tests pass, none skipped |
| `npm test -- server/test/app.test.ts` | Only that file runs, and passes |
| `npx playwright install chromium`, then `npm run e2e` (part 4) | All tests pass |

**Manual check (part 4)**
1. Clone into an empty folder and follow only the README.
2. Sign up, sign in, see "Welcome, {name}", reload, then log out. Opening `/home` should return to `/signin`.
3. Sign up again with the same email. The message should be identical.
4. Switch theme and reload; the choice should remain. Check text contrast in both themes.
5. Complete both forms by keyboard, and view each page at 320px wide.
