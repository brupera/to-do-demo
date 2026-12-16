# Spec: Add a task

Intent: ./intent.md · Status: Approved · Approved by: Bhagwantsingh Rupera

## Functional requirements

**Backend**
- FR-1 A signed-in user can add a task with a title. The title is trimmed and must then be 1 to 200 characters. Two tasks can have the same title.
- FR-2 A signed-in user can get all of their own tasks, newest first.
- FR-3 Adding and listing tasks need a valid Bearer token; without one the response is 401. The owner is always the signed-in user and is never read from the request.

**Frontend**
- FR-4 `/home` shows the user's tasks, newest first, below a form for adding one. If there are none, it says so.
- FR-5 Adding a task puts it at the top of the list without a reload, clears the field and returns focus to it.
- FR-6 Submitting an invalid title shows an inline error and sends nothing. While a task is being sent, the button is disabled and shows loading. If adding fails, the error appears and the typed title stays.
- FR-7 If the tasks cannot be loaded, `/home` says so. The welcome message and Logout still work.

## Non-functional requirements
- NFR-1 Task titles are user data: they are never logged, and the page shows them as plain text, never as HTML.
- NFR-2 Input is validated against a schema and unknown fields are rejected. Errors are `{ message }`, with the request ID and logging that all routes have today.
- NFR-3 One indexed query returns a user's tasks.
- NFR-4 `/home` still meets WCAG 2.2 AA in both themes. The field has a visible label, errors are linked to it, a new task is announced to screen readers, and everything works by keyboard.
- NFR-5 `/home` has no horizontal scrolling from 320px up, even with a 200-character title that has no spaces.
- NFR-6 Sign up, sign in, the welcome message and logout behave as before. Their existing tests pass unchanged.

## Design

The server gets a new `modules/tasks/` folder and the client a new `features/tasks/` folder, following the layout of the auth feature. No new packages are needed. `docs/system/overview.md` and the README's API table are updated.

### API / interfaces

| Endpoint | Request | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/tasks` | Bearer token, `{ title }` | 201 `{ task }` | 400, 401 |
| `GET /api/tasks` | Bearer token | 200 `{ tasks }` | 401 |

- `task` is `{ id, title }`. `tasks` is an array of these, newest first, and is empty if the user has none.
- Both routes use the existing `requireAuth`, which runs before the title is validated.
- Validation messages: "Title is required." and "Title must be at most 200 characters."
- All of the user's tasks are returned at once; there is no paging.

### Data model changes
New `tasks` collection; no existing data to migrate. To roll back, drop the collection.

| Field | Type | Rules |
| --- | --- | --- |
| `userId` | ObjectId, refers to `users` | required, set from the signed-in user |
| `title` | string | required, at most 200 characters |
| `createdAt`, `updatedAt` | date | set automatically |

Index: `userId`, then newest first (`createdAt` and `_id`, both descending). `_id` settles the order of tasks created at the same moment.

### UI
No mock supplied. The tasks go in the existing home card and reuse its theme, field and button styles. From top to bottom:
1. The welcome message, as today.
2. A "New task" field and an "Add task" button.
3. A "Your tasks" heading and the list. Long titles wrap. With no tasks it reads "No tasks yet. Add your first one above."
4. The Logout button, as today.

- The form and list appear together once the tasks have loaded, so a new task cannot be overwritten by a list that arrives late.
- The title error appears on submit, not when the field is left. Otherwise, leaving the field after adding a task would show "Title is required."
- If loading fails, the form and list are replaced by "Could not load your tasks. Reload to try again."
- If adding fails without a message from the server, the text is "Could not reach the server. Please try again.", as on the sign-in page.

## Acceptance criteria

**API**
- AC-1 (FR-1) Given a signed-in user, when they add a title with spaces around it, then the response is 201 with only `id` and the trimmed `title`, and the task is saved under that user.
- AC-2 (FR-1) Given a user with a task, when they add the same title again, then both tasks are saved.
- AC-3 (FR-2, NFR-3) Given a user with several tasks, when they list them, then all are returned newest first, including tasks created at the same moment, and the query uses the index. A user with no tasks gets an empty array.
- AC-4 (FR-2, FR-3) Given two users with tasks, when each lists their tasks, then each gets only their own.
- AC-5 (FR-3) Given a missing, altered or expired token, when either endpoint is called, then the response is 401 `{ message }` and nothing is saved.
- AC-6 (FR-1, FR-3, NFR-2) Given a title that is missing, not text, blank or 201 characters after trimming, or an unknown field such as `userId`, when a task is added, then the response is 400 `{ message }` and nothing is saved. A title of exactly 200 characters is accepted.
- AC-7 (NFR-1, NFR-2) Given a task is added, refused, or fails with an unexpected error, when the logs and responses are checked, then the title is not in the logs, each response has a request ID, and the error response has no internal detail.

**Home page**
- AC-8 (FR-4, FR-5) Given a signed-in user with no tasks, when they open `/home`, then they see the empty message; when they add two tasks, then both appear without a reload, the newest at the top, and the field is empty and focused.
- AC-9 (FR-4) Given a user who has added a task, when they log out and sign in again, then the task is still in their list.
- AC-10 (FR-6) Given a blank title or one over 200 characters, when it is submitted, then an inline error appears and no request is sent.
- AC-11 (FR-6) Given a task is being sent, then the button is disabled and shows loading, and submitting again sends nothing more; when it fails, then the error appears, the title stays and it can be sent again.
- AC-12 (FR-7) Given the tasks cannot be loaded, when `/home` opens, then the load error appears in place of the form and list, and the welcome message and Logout still work.
- AC-13 (NFR-1) Given a title containing HTML, when it is listed, then it appears exactly as typed and nothing in it runs.
- AC-14 (NFR-4) Given `/home` with tasks, with no tasks and with a title error, in each theme, when an automated accessibility scan runs, then it finds no WCAG A or AA violations. A task can be added by keyboard alone, and is announced through a status message.
- AC-15 (NFR-5) Given a 200-character title with no spaces, when `/home` opens at 320, 768 and 1280px, then nothing scrolls horizontally.
- AC-16 (NFR-6) Given this change, when the existing test suites run, then they pass unchanged.

## Flagged concerns
| Concern | Policy | Owner | Resolution |
| --- | --- | --- | --- |
| Nothing limits how fast a signed-in user can add tasks, or how many they can have. The full list is returned each time, so a very large one would slow the server and the page. Is a rate limit or a maximum number of tasks needed? | security-baseline rule 9 | Security owner | Accepted for the local demo; limits are required before any deployment. (Bhagwantsingh Rupera, 2026-12-16) |
| Titles are free text, so users may enter personal data. With deleting and editing out of scope, they cannot remove or correct it. Is that acceptable until a later change? | security-baseline rule 5 | Product owner | Accepted until a delete feature is added, which should be the next story. (Bhagwantsingh Rupera, 2026-12-16) |

TODO-1 accepted running without HTTPS for local use only (security-baseline rule 11). That still applies, and task titles would now be exposed too.

## Test approach
Same tools as TODO-1: integration tests call the API against an in-memory MongoDB, and end-to-end tests run both apps in a browser.

| AC | Unit | Integration | End-to-end |
| --- | --- | --- | --- |
| AC-1 to AC-7 | | ✓ | |
| AC-8 | ✓ | | ✓ |
| AC-9 | | | ✓ |
| AC-10 to AC-12 | ✓ | | ✓ |
| AC-13 | ✓ | | |
| AC-14, AC-15 | | | ✓ |
| AC-16 | ✓ | ✓ | ✓ |
