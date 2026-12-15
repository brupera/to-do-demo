# System overview

## Purpose

A small to-do web app where users create, complete and delete tasks. It exists to demonstrate the AI-native SDLC kit end to end.

## Modules

| Module                              | Folder    | State                             |
| ----------------------------------- | --------- | --------------------------------- |
| Backend: Express and TypeScript API | `server/` | Foundation only, no endpoints yet |
| Frontend: Angular                   | `client/` | Not started                       |

Inside `server/src`:

- `index.ts` checks settings, connects to MongoDB and starts listening. It exits with an error if any of these fail.
- `app.ts` builds the Express app, so tests can use it without a database or port.
- `config/` reads and validates settings.
- `lib/` holds the logger.
- `middleware/` holds request IDs and error handling.
- `modules/` will hold one folder per feature.

## Data flow

Each API request passes through these steps in order:

1. It gets a request ID, returned in the `X-Request-Id` header.
2. CORS allows only the Angular dev server, `http://localhost:4200`.
3. The JSON body is parsed.
4. The feature's route handles it. Unknown routes return 404.
5. Errors are returned as `{ message }`. Details of unexpected errors go to the log under the request ID.

Logs are one JSON object per line on standard output, with emails masked.

## External systems

- MongoDB, through Mongoose. Nothing is stored yet.

## Environments

Local development only. Settings come from `server/.env`; see `server/.env.example`.
