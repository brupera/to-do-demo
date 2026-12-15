# System overview

## Purpose

A small to-do web app where users create, complete and delete tasks. It exists to demonstrate the AI-native SDLC kit end to end.

## Modules

| Module                              | Folder    | State                            |
| ----------------------------------- | --------- | -------------------------------- |
| Backend: Express and TypeScript API | `server/` | Register, login and current user |
| Frontend: Angular                   | `client/` | Sign up, sign in and home pages  |

Inside `server/src`:

- `index.ts` checks settings, connects to MongoDB and starts listening. It exits with an error if any of these fail.
- `app.ts` builds the Express app, so tests can use it without a database or port.
- `config/` reads and validates settings.
- `lib/` holds the logger.
- `middleware/` holds request IDs, error handling, input validation, rate limits and the sign-in check (`requireAuth`).
- `modules/` holds one folder per feature. `modules/auth/` has the routes, controller, service, schemas, token code and user model.

Inside `client/src`:

- `app/core/` holds what the whole app shares: `auth/` (service, interceptor, guard) and `theme/` (service and toggle).
- `app/features/` holds one folder per feature: `auth/` (sign up, sign in) and `home/`. Each page loads only when it is opened.
- `styles/_theme.scss` holds every colour, space, radius and shadow as CSS variables. `styles/_forms.scss` holds the card, field and button styles.
- `environments/environment.ts` holds the API address.

## Data flow

Each API request passes through these steps in order:

1. It gets a request ID, returned in the `X-Request-Id` header.
2. CORS allows only the Angular dev server, `http://localhost:4200`.
3. The JSON body is parsed.
4. The feature's route handles it. Unknown routes return 404.
5. Errors are returned as `{ message }`. Details of unexpected errors go to the log under the request ID.

### Accounts and sign-in

- **Register** hashes the password with bcrypt and creates the user. New and known emails get the same response after the same bcrypt work, so neither reveals whether an email is registered.
- **Login** compares the password, using a stand-in hash when the email is unknown, and returns a JWT. The token holds the user ID and lasts 1 hour. There is no refresh token and the server cannot cancel a token early.
- **`requireAuth`** protects a route. It checks the Bearer token, loads the user into `res.locals.user`, and returns 401 if either fails. The route must still check access to the specific resource.
- Register and login are limited per IP address, with counts held in memory. This suits a single server only.
- Registrations, successful logins and failed logins are logged for audit.

In the client:

- `/signup` goes to `/signin` with the API's message, `/signin` goes to `/home`, and logging out returns to `/signin`. The default address and unknown addresses also go to `/signin`.
- `AuthService` calls the API and keeps the token in localStorage.
- `authInterceptor` adds the Bearer token to requests to this API only. If the API rejects the token, it signs the user out.
- `authGuard` sends visitors without an unexpired token to `/signin`. It only decides which page to show; the API does the real check.
- `ThemeService` follows the device's light/dark setting until the user picks a theme, which is kept in localStorage.

Logs are one JSON object per line on standard output, with emails masked.

## External systems

- MongoDB, through Mongoose.

| Collection | Fields                                                    | Notes                                                                                                |
| ---------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `users`    | `name`, `email`, `passwordHash`, `createdAt`, `updatedAt` | Unique index on `email`, stored in lower case. Queries leave out `passwordHash` unless asked for it. |

## Environments

Local development only. Settings come from `server/.env`; see `server/.env.example`.
