# to-do-demo

A small to-do web app where users create, complete and delete tasks. It exists to demonstrate the AI-native SDLC kit end to end.

So far you can create an account, sign in, add tasks and see your list, in a light or dark theme. Completing and deleting tasks come later.

## Prerequisites

- Node.js 22.13 or later in the 22 series, or 24 or later
- MongoDB on port 27017. With Docker running, this starts one:

  ```
  docker run -d --name to-do-demo-mongo -p 27017:27017 mongo:8
  ```

## Install

Run from the repository root:

```
npm ci
```

## Configure the server

1. Copy `server/.env.example` to `server/.env`.
2. Generate a secret and paste it after `JWT_SECRET=` in `server/.env`:

   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

| Setting      | Meaning                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| `PORT`       | Port the API listens on. Defaults to 3000. If you change it, also change `client/src/environments/environment.ts`. |
| `MONGO_URI`  | MongoDB connection string. Required.                                                                               |
| `JWT_SECRET` | Signs sign-in tokens. At least 32 characters.                                                                      |

Never commit `server/.env`.

## Run the app

Start MongoDB, then run each of these in its own terminal from the repository root:

```
npm run dev --workspace server
```

```
npm run dev --workspace client
```

Open `http://localhost:4200`, choose **Create an account**, then sign in. The client must run on port 4200, because the API accepts browser requests only from there.

## The API

The API runs at `http://localhost:3000`, and the server restarts when its code changes. Its endpoints are:

| Endpoint                  | Send                                   | Returns                                              |
| ------------------------- | -------------------------------------- | ---------------------------------------------------- |
| `POST /api/auth/register` | `{ name, email, password }`            | 202 `{ message }`, the same for new and known emails |
| `POST /api/auth/login`    | `{ email, password }`                  | 200 `{ token, user }`. The token lasts 1 hour        |
| `GET /api/auth/me`        | `Authorization: Bearer <token>` header | 200 `{ user }`                                       |
| `POST /api/tasks`         | `{ title }` and the same header        | 201 `{ task }`. Titles have at most 200 characters   |
| `GET /api/tasks`          | The same header                        | 200 `{ tasks }`: your own tasks, newest first        |

Errors are always `{ message }`. Each IP address gets 10 login and 5 register requests per 15 minutes, then 429. Restarting the server resets the counts.

To run the compiled server instead of the development one:

```
npm run build
npm start --workspace server
```

## Check your changes

| Command                               | What it does                           |
| ------------------------------------- | -------------------------------------- |
| `npm test`                            | Runs all unit and API tests            |
| `npm test -- server/test/app.test.ts` | Runs one test file                     |
| `npm run e2e`                         | Runs the end-to-end tests in a browser |
| `npm run lint`                        | Checks the code with ESLint            |
| `npm run format`                      | Formats the code with Prettier         |

Before the first `npm run e2e`, install its browser with `npx playwright install chromium`. The end-to-end tests start their own client and API, so stop yours first: ports 3000 and 4200 must be free.

The first `npm test` or `npm run e2e` on a machine downloads MongoDB for the tests (about 900 MB), so it can take several minutes. The tests do not use your own MongoDB.

## Folders

```
client/                   Angular app
  src/app/core/           Shared: auth service, interceptor and guard; theme
  src/app/features/       One folder per feature: auth (sign up, sign in), home, tasks
  src/environments/       API address
  src/styles/             Theme variables and form styles
server/                   Express API
  src/config/             Settings
  src/lib/                Logger
  src/middleware/         Request IDs, errors, validation, rate limits, sign-in check
  src/modules/            One folder per feature: auth, tasks
  test/                   API tests
e2e/                      End-to-end tests
scripts/                  Test runner script
docs/changes/             Intent, spec and plan for each change
docs/system/              How the system works
```

To add a feature, create a folder under `server/src/modules/` and one under `client/src/app/features/`. Protect its API routes with `requireAuth` and its pages with `authGuard`.

## Adding or updating packages

Use npm 11.21 or later, for example `npx npm@11.21.3 install <package> --workspace server`. Some older versions, including 11.3.0, can fail with `Cannot read properties of null (reading 'edgesOut')`. `npm ci` works with either.
