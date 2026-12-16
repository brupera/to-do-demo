# Spec: Starter app with sign up, sign in and a modern theme

Intent: ./intent.md · Status: Approved · Approved by: Bhagwantsingh Rupera

## Intent questions resolved (2026-12-15, Bhagwantsingh Rupera)
- After sign up, go to `/signin` with a neutral message.
- Keep the token in localStorage.
- A sign-in lasts 1 hour. There is no refresh token.
- Passwords need at least 8 characters, with no other composition rule.
- Light/dark mode follows the device by default; a toggle overrides it and is remembered.

## Functional requirements

**Backend**
- FR-1 A visitor can register with name, email and password. New and already registered emails get the same status and body. A known email changes nothing in the database.
- FR-2 A registered user can log in with email and password and receives `{ token, user }`. An unknown email and a wrong password get the same 401 response.
- FR-3 `GET /api/auth/me` returns the user identified by a valid Bearer token. A missing, invalid or expired token, or a deleted user, gets 401.
- FR-4 Token checking is reusable middleware that any later route can apply.
- FR-5 All input is validated against a schema and unknown fields are rejected. Every error body is `{ message }`.
- FR-6 CORS allows only the Angular dev server, `http://localhost:4200`.

**Frontend**
- FR-7 `/signup` has Name, Email, Password and Confirm Password. On success it goes to `/signin` and shows the neutral message.
- FR-8 `/signin` has Email and Password. On success it stores the token and goes to `/home`.
- FR-9 `/home` shows "Welcome, {name}" and a Logout button. Logout removes the token and goes to `/signin`.
- FR-10 `/home` is guarded: without an unexpired token the user goes to `/signin`. The default route and unknown routes also go to `/signin`.
- FR-11 An interceptor adds the Bearer token to requests to this API only. If the API rejects the token, the app removes it and goes to `/signin`.
- FR-12 Both forms show inline errors and server errors, a show/hide control on each password field, a disabled submit button with a loading state while sending, and a link to the other form.
- FR-13 The theme follows the device's light/dark setting until the user uses the toggle. That choice survives a reload.

**Project setup**
- FR-14 The root README gives prerequisites and the install, configure and run steps for client and server. `server/.env.example` lists PORT, MONGO_URI and JWT_SECRET with no real secret.

## Non-functional requirements
- NFR-1 Passwords are hashed with bcrypt, cost 12. The hash is never returned or logged.
- NFR-2 Register and login do the same bcrypt work whether or not the email exists, so response time does not give it away.
- NFR-3 Register and login are rate-limited per IP address and return 429 over the limit. The limits are 10 login and 5 register requests per 15 minutes.
- NFR-4 Registration attempts, successful logins and failed logins are logged with a request ID and masked email. Passwords, tokens and full emails are never logged.
- NFR-5 Every response carries an `X-Request-Id` header. Unexpected errors return a generic message, and details are logged under that ID.
- NFR-6 The server refuses to start if MONGO_URI is missing, or if JWT_SECRET is missing or shorter than 32 characters.
- NFR-7 Pages meet WCAG 2.2 AA in both themes: visible labels, errors linked to their inputs, text contrast of at least 4.5:1, and full keyboard use.
- NFR-8 Layout works from 320px to desktop widths with no horizontal scrolling.
- NFR-9 Install, build, test, lint and format run from the repo root, as listed in `CLAUDE.md`.

## Design

### Structure
- npm workspaces at the root: `client` (Angular) and `server` (Express). Prettier and ESLint are installed at the root.
- `client/src/app`: `core/` (AuthService, interceptor, guard, theme service), `features/auth/` (sign up, sign in), `features/home/`. Later features get their own folder under `features/`.
- `server/src`: `config/`, `middleware/`, and `modules/auth/` (routes, controller, service, schemas, user model). Later features get their own folder under `modules/`.

### API / interfaces

| Endpoint | Request | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `{ name, email, password }` | 202 `{ message }` | 400, 429 |
| `POST /api/auth/login` | `{ email, password }` | 200 `{ token, user }` | 400, 401, 429 |
| `GET /api/auth/me` | Bearer token | 200 `{ user }` | 401 |

- `user` is `{ id, name, email }`. All errors are `{ message }`; unknown routes return 404 and unexpected errors 500.
- Register message: "If this email is new, your account is ready. Please sign in."
- Login failure message: "Email or password is incorrect."
- Validation: name is 1 to 100 characters after trimming. Email must be valid, and is trimmed and lower-cased. A new password is at least 8 characters and at most 72 bytes, because bcrypt ignores anything longer. Login requires only a non-empty password of at most 72 bytes.
- Token: JWT signed with HS256 (no other algorithm accepted), holding the user ID and a 1-hour expiry.

### Data model changes
New `users` collection; no existing data to migrate.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | required |
| `email` | string | required, lower-case, unique index |
| `passwordHash` | string | required, excluded from queries by default |
| `createdAt`, `updatedAt` | date | set automatically |

The unique index also covers two simultaneous registrations: the losing request gets the normal 202 response.

### UI
No mock supplied. The look follows the intent:
- Centred glass-effect card (16px radius, subtle shadow) on an indigo to violet gradient, with a clear title and muted subtitle.
- Inter font, served by the app and not fetched from a third party.
- Inputs with a primary-colour focus ring and a red border on error; full-width rounded button with hover and loading states.
- Colours, spacing, radius and shadow are CSS variables in `client/src/styles/_theme.scss`. Dark mode overrides the colour variables only.
- The theme toggle is in the top-right corner of every page.

## Acceptance criteria

**Register and log in (API)**
- AC-1 (FR-1, NFR-1) Given a new email, when valid details are registered, then the response is 202 with the neutral message and the stored password is a bcrypt hash.
- AC-2 (FR-1) Given a registered email, when it is registered again in any letter case, then status and body match AC-1 and the existing user is unchanged.
- AC-3 (FR-2, NFR-1) Given a registered user, when they log in correctly, then the response is 200 with a token expiring in 1 hour and a `user` containing only id, name and email.
- AC-4 (FR-2) Given an unknown email or a wrong password, when login is attempted, then both return 401 with identical bodies.
- AC-5 (NFR-2) Given a known and an unknown email, when register or login is called, then one bcrypt operation at cost 12 runs in each case.

**Protected access and errors (API)**
- AC-6 (FR-3, FR-4) Given a valid token, when `/me` is called, then that user is returned without a password hash.
- AC-7 (FR-3, FR-4) Given a missing, altered or expired token, or a deleted user, when `/me` is called, then the response is 401 `{ message }`.
- AC-8 (FR-5) Given a missing, invalid or unknown field, or malformed JSON, when register or login is called, then the response is 400 `{ message }` and nothing is saved.
- AC-9 (FR-6) Given a request from `http://localhost:4200`, then CORS allows it; given any other origin, then no CORS permission is returned.
- AC-10 (NFR-3) Given a client at the rate limit, when it sends one more request, then the response is 429 `{ message }`.
- AC-11 (NFR-4, NFR-5) Given a registration, a login, a failed login and an unexpected error, when the logs and responses are checked, then each has a request ID, the logs hold no password, token or full email, and the error response has no internal detail.
- AC-12 (NFR-6) Given a missing MONGO_URI, or a missing or short JWT_SECRET, when the server starts, then it exits with an error naming the variable but not its value.

**Pages**
- AC-13 (FR-7) Given valid sign-up details, when submitted, then the user lands on `/signin` and sees the neutral message.
- AC-14 (FR-8, FR-9, FR-11) Given a registered user, when they sign in, then they land on `/home` and see "Welcome, {name}".
- AC-15 (FR-9, FR-10) Given a signed-in user, when they log out, then the token is removed, they land on `/signin`, and opening `/home` returns them to `/signin`.
- AC-16 (FR-10) Given a visitor with no token or an expired one, when they open `/home`, `/` or an unknown route, then they land on `/signin`.
- AC-17 (FR-11) Given a stored token the API rejects, when `/home` loads, then the token is removed and the user lands on `/signin`.
- AC-18 (FR-11) Given a stored token, when a request goes to another origin, then no Bearer token is attached.
- AC-19 (FR-12) Given an empty or invalid field, or passwords that do not match, when the field is left or the form is submitted, then an inline error appears and no request is sent.
- AC-20 (FR-12) Given a request in progress, then the submit button is disabled and shows loading; when it fails, then the server message appears and the form can be sent again.
- AC-21 (FR-12) Given either form, when show/hide is used, then that password becomes visible or hidden; when the link is used, then the other form opens.
- AC-22 (FR-13) Given no saved choice, then the theme matches the device; given the toggle is used, when the page reloads, then the chosen theme remains.
- AC-23 (NFR-7) Given each page in each theme, when an automated accessibility scan runs, then it finds no WCAG A or AA violations, and both forms can be completed by keyboard alone.
- AC-24 (NFR-8) Given widths of 320, 768 and 1280px, when each page opens, then nothing scrolls horizontally.

**Setup**
- AC-25 (FR-14, NFR-9) Given a fresh clone and the README prerequisites, when only the README steps are followed, then AC-13 to AC-15 can be completed with no errors, and every `CLAUDE.md` command succeeds.

## Flagged concerns
| Concern | Policy | Owner | Resolution |
| --- | --- | --- | --- |
| A script injected into the page could read the token in localStorage. The product decision is to accept this for now. | security-baseline (general; no specific rule) | Security owner | Accepted for the demo; revisit before real users. (Bhagwantsingh Rupera, 2026-12-15) |
| Someone can still test an email by registering it with their own password and then trying to log in. Closing this gap needs email verification, which is out of scope. | security-baseline rule 8 | Security owner | Accepted for the demo; email verification would be a later change. (Bhagwantsingh Rupera, 2026-12-15) |
| A person who registers an email they already use gets no hint that the account exists, and may be confused when the new password fails. | security-baseline rule 8 | Product owner | Accepted; the neutral message already tells them to sign in. (Bhagwantsingh Rupera, 2026-12-15) |
| Are the proposed rate limits right? Counts are held in memory, so they reset on restart and are not shared between servers. | security-baseline rule 9 | Security owner | Approved: 10 login and 5 register requests per 15 minutes per IP address, held in memory, for a single server. (Bhagwantsingh Rupera, 2026-12-15) |
| Logout removes the token from the browser only. A copied token works until it expires, up to 1 hour. | security-baseline rule 6 | Security owner | Accepted; the 1-hour expiry limits the risk. (Bhagwantsingh Rupera, 2026-12-15) |
| HTTPS is not set up because deployment is out of scope. It is needed before any non-local use. | security-baseline rule 11 | Architect | Accepted for local use only; required before any deployment. (Bhagwantsingh Rupera, 2026-12-15) |
| Packages not named in the intent. Runtime: `jsonwebtoken`, `cors`, `zod`, `express-rate-limit`, `@fontsource/inter`. Development: Prettier, ESLint, a unit test runner, `supertest`, `mongodb-memory-server`, Playwright with `@axe-core/playwright`. | security-baseline rule 10 | Architect | Approved as listed, with a vulnerability check at install. (Bhagwantsingh Rupera, 2026-12-15) |

## Test approach
Integration tests call the API against an in-memory MongoDB. End-to-end tests run both apps in a browser.

| AC | Unit | Integration | End-to-end |
| --- | --- | --- | --- |
| AC-1 to AC-4 | | ✓ | |
| AC-5 | ✓ | | |
| AC-6 to AC-11 | | ✓ | |
| AC-12 | ✓ | | |
| AC-13 to AC-15 | | | ✓ |
| AC-16, AC-17 | ✓ | | ✓ |
| AC-18 | ✓ | | |
| AC-19 to AC-21 | ✓ | | ✓ |
| AC-22 to AC-24 | | | ✓ |
| AC-25 | | | Manual check from a fresh clone |
