# Plan: Add a task

Spec: ./spec.md · Status: Approved · Approved by: Bhagwantsingh Rupera

## Decision (approved 2026-12-16)
**One merge request for all 18 files.** The guideline is about 15, but most of these are small, and the API on its own gives users nothing to see.

## Files to change

**Server**

| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `server/src/modules/tasks/task.model.ts` | New: `tasks` collection with its index | FR-1, FR-2, NFR-3 |
| `server/src/modules/tasks/tasks.schemas.ts` | New: title rules | FR-1, NFR-2, AC-6 |
| `server/src/modules/tasks/tasks.service.ts` | New: add a task for a user; list a user's tasks | FR-1, FR-2, AC-1 to AC-4 |
| `server/src/modules/tasks/tasks.controller.ts` | New: take the owner from `res.locals.user`; return only `id` and `title` | FR-3, AC-1, AC-4 |
| `server/src/modules/tasks/tasks.routes.ts` | New: `POST /` and `GET /`, both behind `requireAuth` | FR-3, AC-5 |
| `server/src/app.ts` | Mount the routes at `/api/tasks` | FR-1, FR-2 |
| `server/src/middleware/validate.ts` | Take over the "unknown field" error messages from the auth schemas, so both features share them | NFR-2, AC-6 |
| `server/src/modules/auth/auth.schemas.ts` | Import those messages; no change in behaviour | NFR-6 |
| `server/test/helpers.ts` | Add sign-in and task helpers; also empty `tasks` after each test | AC-1 to AC-7 |
| `server/test/tasks.test.ts` | New tests | AC-1 to AC-7 |

**Client and end-to-end**

| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `client/src/app/features/tasks/tasks.service.ts` | New: call the two endpoints | FR-4, FR-5 |
| `client/src/app/features/tasks/tasks.ts`, `tasks.html` | New: the form, list, and empty, loading and error states | FR-4 to FR-7, NFR-1, NFR-4, NFR-5 |
| `client/src/app/features/tasks/tasks.spec.ts` | New tests | AC-8, AC-10 to AC-13 |
| `client/src/app/features/home/home.ts` | Show the tasks between the welcome message and Logout | FR-4, FR-7 |
| `e2e/tasks.spec.ts` | New tests | AC-8 to AC-12, AC-14, AC-15 |

**Docs**

| File | Change | Why (FR/AC) |
| --- | --- | --- |
| `README.md` | What the app does, API table and folder list | Spec, Design |
| `docs/system/overview.md` | Tasks modules, data flow and collection | Spec, Design |

## Order of work
Commit after each step.

1. Write failing API tests for AC-1 to AC-7, with the helpers they need.
2. Move the shared validation messages into `validate.ts`. The existing tests must still pass.
3. Build the model, schema, service, controller and routes, and mount them. AC-1 to AC-7 pass.
4. Write failing unit tests for AC-8 and AC-10 to AC-13, and end-to-end tests for AC-8 to AC-12, AC-14 and AC-15.
5. Build the tasks service and component, then add it to the home page. Fix any accessibility or layout problems the tests find.
6. Update the README and overview, then run the full proof. The existing suites passing covers AC-16.

## Details worth knowing
- **The 200-character limit is checked by the API's input schema, not by Mongoose.** A Mongoose length error quotes the whole title, and unexpected errors are logged in full, which would break NFR-1.
- **AC-3 checks the query the API really runs,** using MongoDB's profiler, to confirm that it uses the index and does no separate sort.
- **AC-7 makes MongoDB itself reject a save,** so the test covers a real database error and not an invented one.
- **The title field is read-only while a task is being sent.** Otherwise, anything typed in that moment would be lost when the field clears.

## Risks and rollback
- **Showing one user's tasks to another** is the most serious possible fault. Every query takes the user from the token, and AC-4 and AC-6 test it.
- **The home page changes for everyone.** Existing tests for it are not edited, so they show whether the welcome message, logout, accessibility or layout break.
- **`validate.ts` and `auth.schemas.ts` are shared with sign-up and sign-in.** Only where the messages are defined changes, and the existing tests check them.
- **`server/test/helpers.ts` is used by every API test.** The change only adds to it.
- **Automated scans cannot judge text contrast over gradients and glass.** The new text uses existing theme colours and is also checked by eye.
- **Rollback:** revert the merge request. The `tasks` collection can stay unused or be dropped; no existing data changes.

## Proof it works
Run from the repo root, with ports 3000 and 4200 free.

| Command | Expected result |
| --- | --- |
| `npm ci` | Installs; `package-lock.json` is unchanged, as there are no new packages |
| `npm run lint` | No errors |
| `npm run build` | Server and client build |
| `npm test` | All tests pass, none skipped: the existing 84 server and 62 client tests, plus the new ones |
| `npm test -- server/test/tasks.test.ts` | Only that file runs, and passes |
| `npm run e2e` | All tests pass: the existing 26, plus the new ones |

**Manual check**
1. Sign in with a new account. The empty message shows below the form.
2. Add two tasks, one with the mouse and one with the keyboard. The newest is at the top, and the field is ready for the next.
3. Submit an empty title. An error appears, and nothing is added.
4. Reload, then log out and sign in again. Both tasks are still there.
5. Sign in as a second user. The first user's tasks do not appear.
6. View the page in both themes and at 320px wide with a long title.
