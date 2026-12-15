# Intent: Starter app with sign up, sign in and a modern theme

Jira: TODO-1 · Status: Accepted · Owner: Bhagwantsingh Rupera · Date: 2026-12-15
Builds on: none

## Problem
to-do-demo has no application code. Users cannot create an account or sign in, and developers have no structure to add to-do features to.

## Outcome
A new user can create an account, sign in, see a welcome page with their name, and log out. Developers can add later features without restructuring the app.

Success signal: from a fresh clone, following only the README, a developer can run the app and complete sign up, sign in, welcome page and logout with no errors.

## Affected users and systems
- Users: people using the to-do app; developers building on it
- Systems: Frontend (Angular), Backend (Node.js), and a new MongoDB database

## Constraints
**Stack and structure**
- `/client`: Angular 17+ with standalone components, Router, Reactive Forms, HttpClient and SCSS. No UI library.
- `/server`: Node.js 20+, Express and TypeScript, MongoDB with Mongoose, JWT, bcrypt.
- Root README with setup and run steps; `server/.env.example` with PORT, MONGO_URI and JWT_SECRET.

**API**
- `POST /api/auth/register`, `POST /api/auth/login` (returns `{ token, user }`) and `GET /api/auth/me` (Bearer token required).
- Reusable JWT middleware, input validation, errors as `{ message }`, CORS for the Angular dev server. Never return the password hash.

**Pages**
- `/signup` (name, email, password, confirm password), `/signin` (email, password) and a guarded `/home` ("Welcome, {name}" and Logout). The default route goes to `/signin`.
- AuthService keeps the token in localStorage; an interceptor sends it.
- Inline validation errors, password show/hide, loading state on submit, links between the two forms.

**Look and feel**
- Centred glass-effect card (16px radius, subtle shadow) on an indigo to violet gradient; Inter font; clear title and muted subtitle.
- Inputs have a primary-colour focus ring and a red border on error; full-width rounded button with hover and loading states.
- Light and dark mode through CSS variables in `styles/_theme.scss`. Responsive from mobile to desktop. Accessible labels, contrast and keyboard use.

**Security**
- The security-baseline skill applies, including rate limits on sign up and sign in (rule 9) and audit logging of sign-in events (rule 12).
- Sign up must not reveal whether an email is registered (rule 8). **Decided 2026-12-15:** this replaces the original request for a 409 on duplicate emails. New and known emails must get the same response, so sign up cannot return `{ token, user }`.

## Out of scope
- Any to-do features
- Email verification, password reset, social sign-in, profile editing and roles
- Deployment and CI pipeline

## Open questions
- [ ] After sign up, is it acceptable to send the user to `/signin` with a neutral message, instead of signing them in directly?
- [ ] Is a token in localStorage acceptable? A script injected into the page could read it; an httpOnly cookie avoids that but changes the Bearer token design.
- [ ] How long should a sign-in last before the token expires?
- [ ] What is the minimum password rule?
- [ ] Should light/dark mode follow the device setting, a toggle on the page, or both?
