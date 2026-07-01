# Inkwell — Personal Diary

A full-stack personal diary built with React, Vite, Node.js, and Express. Users can register, log in, and create, read, edit, and delete their own diary entries. Authentication uses server-side sessions—there are no JWTs.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. In development, Express serves the Vite-powered
React interface and the API from the same server, so registration and diary
requests always use the correct backend. If port 3000 is already in use, stop
the process using it before starting the app again.

Vite still hot-reloads React and CSS changes. Restart `npm run dev` after
changing files inside the `server` directory.

## Production

```bash
npm run build
npm start
```

The production server serves both the API and the React build on port 3000 (or `PORT`). Set `SESSION_SECRET` to a private value when deploying.

## Data storage

- `server/data/Users.json` stores user IDs, usernames, and plain-text passwords as requested.
- `server/data/diary.json` stores entries linked to their owner via `userId`.

The API always filters edits, reads, and deletes by the logged-in user's session ID, so one user cannot access another user's entries.

> Plain-text passwords are intentionally used for this educational project. Real applications should hash passwords and use a persistent session store.
