# One Space

Notes, to-dos, grocery lists, and money tracking in one place — synced
securely across every device you sign into. Open source, self-hostable, and
built with Next.js.

## Features

- **Notes** — markdown content, color tags, pinning, search
- **To-dos** — priorities, due dates, active/completed filters
- **Grocery lists** — add items and check them off while shopping
- **Money Tracker** — income/expense log with a live breakdown chart; bank
  accounts, credit cards (with EMI tracking), and loans as selectable payment
  sources with real balance sync; per-user custom categories (seeded with a
  standard list, freely editable) with optional monthly budgets and overspend
  warnings
- **Auth** — email/password (bcrypt-hashed, email-verified) or Google/GitHub OAuth, via [Auth.js](https://authjs.dev)
- **Sync** — everything lives in your own Postgres database, so any device you log into sees the same data
- Modern, responsive UI (Tailwind CSS + shadcn/ui) with light/dark mode and PWA installability

## Tech stack

Next.js 16 (App Router, Server Actions) · TypeScript · Prisma + PostgreSQL ·
Auth.js v5 · Tailwind CSS v4 + shadcn/ui · Zod · React Hook Form

## Getting started

### 1. Prerequisites

- Node.js 20+
- A PostgreSQL database — a local instance, [Neon](https://neon.tech), [Supabase](https://supabase.com), [Railway](https://railway.app), or `docker run -e POSTGRES_PASSWORD=... -p 5432:5432 postgres:16-alpine`

### 2. Install and configure

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `DATABASE_URL` — your Postgres connection string
- `DIRECT_URL` — only needed if your host pools connections (see box below); otherwise leave unset
- `AUTH_SECRET` — generate with `npx auth secret`
- `APP_URL` — `http://localhost:3000` in development
- OAuth (`GOOGLE_CLIENT_ID`/`SECRET`, `GITHUB_CLIENT_ID`/`SECRET`) and `BREVO_API_KEY` are optional — leave them blank and the app falls back to logging verification/reset emails to the console instead of sending them, and hides OAuth buttons that aren't configured.

> **Using Neon (or another pooled Postgres provider)?** Its default
> connection string points at a pooler (hostname contains `-pooler`), which
> can't hold the advisory lock `prisma migrate` needs and will fail with a
> `P1002` timeout. Set `DATABASE_URL` to the pooled string (best for the
> running app) and `DIRECT_URL` to the same provider's direct/unpooled
> string (used only for migrations) — in Neon's dashboard this is
> **Connection Details** with "Pooled connection" toggled off.

### 3. Set up the database

```bash
npx prisma migrate deploy   # applies the committed migrations
npx prisma generate         # regenerates the client (also runs on postinstall)
```

For local schema changes during development, use `npx prisma migrate dev` instead.

### 4. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying

The app has no Vercel-specific code, so it runs anywhere Next.js does. A
common path:

1. Push a managed Postgres database (Neon, Supabase, Railway, ...) and copy its connection string into `DATABASE_URL`.
2. Deploy to [Vercel](https://vercel.com/new) (or any Node host), setting the same environment variables from `.env.example`.
3. Run `npx prisma migrate deploy` against the production database (e.g. as a build step or one-off command).
4. Register OAuth apps for Google/GitHub if you want those sign-in options, with redirect URI `{APP_URL}/api/auth/callback/{provider}`.

See [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) for a detailed, Vercel-specific walkthrough.

## Project structure

```
src/
  app/                 routes: marketing page, auth pages, dashboard
  auth.ts              Auth.js config (providers, callbacks)
  auth.config.ts        edge-safe subset used by the proxy/middleware
  proxy.ts              route protection for /dashboard
  actions/              Server Actions — notes, todos, grocery, auth, profile,
                         cash-balance, bank-accounts, credit-cards, loans,
                         categories, expenses
  components/            UI components, grouped by feature (notes, todos,
                         grocery, money-tracker + its bank-accounts/
                         credit-cards/loans/categories/expenses sub-areas,
                         settings, auth, layout, ui)
  lib/                   Prisma client, validation schemas, mailer, rate
                         limiter, default categories
prisma/schema.prisma      data model
```

## Security notes

- Passwords are hashed with bcrypt; sessions use signed, httpOnly JWT cookies.
- Credentials sign-in requires a verified email; password reset tokens are single-use and expire after an hour.
- Auth-sensitive Server Actions are rate-limited per IP/email via a small in-memory limiter (`src/lib/rate-limit.ts`). This is per-instance — if you deploy multiple instances behind a load balancer, swap it for a shared store (e.g. Upstash Redis) to keep limits accurate across instances.
- The `prisma` CLI currently pulls in transitive dev dependencies (`mysql2`, `deepmerge-ts`) with known advisories, used only by Prisma's multi-database tooling and not exercised by this Postgres-only app or shipped in the runtime client. Track `npm audit` for when a patched release lands.

## License

MIT — see [LICENSE](LICENSE).
