# to-do-demo

A small to-do web app where users create, complete and delete tasks. It exists to demonstrate the AI-native SDLC kit end to end.

So far the repository holds the server foundation: settings, logging, error handling and CORS. Accounts and the web client come next.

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

| Setting      | Meaning                                       |
| ------------ | --------------------------------------------- |
| `PORT`       | Port the API listens on. Defaults to 3000.    |
| `MONGO_URI`  | MongoDB connection string. Required.          |
| `JWT_SECRET` | Signs sign-in tokens. At least 32 characters. |

Never commit `server/.env`.

## Run the server

```
npm run dev --workspace server
```

The API is then at `http://localhost:3000`, and the server restarts when its code changes. There are no endpoints yet, so every address returns 404 `{ "message": "Not found." }`.

To run the compiled version instead:

```
npm run build
npm start --workspace server
```

## Check your changes

| Command                               | What it does                   |
| ------------------------------------- | ------------------------------ |
| `npm test`                            | Runs all tests                 |
| `npm test -- server/test/app.test.ts` | Runs one test file             |
| `npm run lint`                        | Checks the code with ESLint    |
| `npm run format`                      | Formats the code with Prettier |

## Adding or updating packages

Use npm 11.21 or later, for example `npx npm@11.21.3 install <package> --workspace server`. Some older versions, including 11.3.0, can fail with `Cannot read properties of null (reading 'edgesOut')`. `npm ci` works with either.
