# Running One Space locally — step by step

## 1. Prerequisites

- **Node.js 20+** — check with `node -v`
- **A PostgreSQL database.** Pick one:
  - **Docker** (easiest, no install): you'll run one command in step 3
  - **Local Postgres install** on your machine
  - **A free cloud database** — [Neon](https://neon.tech), [Supabase](https://supabase.com), or [Railway](https://railway.app)

## 2. Install dependencies

Open a terminal in the project folder and run:

```bash
npm install
```

This also runs `prisma generate` automatically (via `postinstall`).

## 3. Get a database running

**Option A — Docker (recommended for local dev):**

```bash
docker run -d --name one_space_pg -e POSTGRES_USER=user -e POSTGRES_PASSWORD=password -e POSTGRES_DB=one_space -p 5432:5432 postgres:16-alpine
```

This starts Postgres in the background on port 5432. To stop it later:
`docker stop one_space_pg`. To start it again: `docker start one_space_pg`.

**Option B — cloud database:** create a free Postgres instance on Neon,
Supabase, or Railway and copy the connection string it gives you.

## 4. Configure environment variables

Copy the example file:

```bash
cp .env.example .env
```

Open `.env` and fill in:

| Variable | What to put |
|---|---|
| `DATABASE_URL` | If you used the Docker command above: `postgresql://user:password@localhost:5432/one_space?schema=public`. If you used a cloud DB: paste the connection string it gave you. |
| `APP_URL` | `http://localhost:3000` |
| `AUTH_SECRET` | Generate one by running `npx auth secret` — copy its output here |

Everything else in `.env` (Google/GitHub OAuth, SMTP) is **optional** — leave
those blank to start. Without OAuth configured, only email/password sign-in
shows up. Without SMTP configured, verification and password-reset emails are
printed to your terminal instead of actually being sent — that's fine for
trying the app out locally.

## 5. Set up the database schema

```bash
npx prisma migrate dev
```

This creates all the tables (users, notes, todos, expenses, etc.) in your
database.

## 6. Run the app

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

## 7. Try it out

1. Click **Get started**, create an account with any email/password (min 8
   characters, upper + lower case + a number).
2. Since SMTP isn't configured, check your **terminal** — the verification
   link will be printed there. Copy it into your browser to verify.
3. Log in, and you'll land on the dashboard. Try creating a note, a to-do,
   a grocery list, and a transaction in **Money Tracker** (add a bank
   account/credit card/loan first if you want to log a transaction against
   one instead of cash).
4. Toggle light/dark mode with the icon in the top bar.

## Troubleshooting

- **"Can't reach database server"** — your database isn't running, or
  `DATABASE_URL` in `.env` doesn't match it. If using Docker, run
  `docker ps` to confirm the container is up.
- **`Error: P1002` / "timed out trying to acquire a postgres advisory lock"
  when running a migration** — you're on a pooled connection (Neon, PgBouncer,
  etc.), which can't hold the lock migrations need. Add a `DIRECT_URL` to
  `.env` with your provider's direct/unpooled connection string (on Neon:
  dashboard → **Connection Details** → toggle "Pooled connection" off), keep
  `DATABASE_URL` as the pooled one for the running app, then retry.
- **Login says "verify your email"** — check the terminal running
  `npm run dev` for the printed verification link (search for "Verify your
  email").
- **Port 3000 already in use** — stop whatever else is using it, or run
  `npm run dev -- -p 3001` and use that port instead.
- **Changed `prisma/schema.prisma`?** — run `npx prisma migrate dev` again to
  apply the change to your database.

## Optional: enable Google/GitHub sign-in

1. Create an OAuth app with [Google](https://console.cloud.google.com/apis/credentials)
   and/or [GitHub](https://github.com/settings/developers).
2. Set the redirect URI to `http://localhost:3000/api/auth/callback/google`
   (or `/github`).
3. Put the client ID/secret into `.env` (`GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET`, etc.) and restart `npm run dev`.
