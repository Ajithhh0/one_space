# Deploying to Vercel

One Space has no Vercel-specific code — it's a standard Next.js app — but a
few things need to be set up outside the `vercel` CLI/dashboard before it'll
actually work in production: a reachable Postgres database, migrations
applied, and (optionally) email + OAuth.

## 1. Provision Postgres

Vercel doesn't host Postgres itself, so use a managed provider. [Neon](https://neon.tech)
is a common pick (serverless Postgres, generous free tier, integrates
directly from the Vercel dashboard under **Storage**).

Neon (and most poolers) gives you two connection strings:

- A **pooled** one (hostname contains `-pooler`) — use this for `DATABASE_URL`.
- A **direct/unpooled** one — use this for `DIRECT_URL`.

This split matters: `prisma migrate` needs an advisory lock that pooled
connections (PgBouncer in transaction mode, Neon's pooler, etc.) can't hold,
and fails with a `P1002` timeout if you only set `DATABASE_URL` to the pooled
string. Set both.

## 2. Set environment variables

In the Vercel project's **Settings → Environment Variables**, add everything
from `.env.example`:

| Variable | Required? | Notes |
|---|---|---|
| `DATABASE_URL` | yes | pooled connection string |
| `DIRECT_URL` | yes, if your provider pools | direct/unpooled string, used only for migrations |
| `APP_URL` | yes | your production URL, e.g. `https://one-space.vercel.app` or a custom domain — **no trailing slash**. Used to build links in verification/reset emails. |
| `AUTH_SECRET` | yes | generate with `npx auth secret`; use a different value than local dev |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | enables Google sign-in button |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | optional | enables GitHub sign-in button |
| `BREVO_API_KEY` | optional but recommended | without it, verification/reset emails are only logged to Vercel's function logs, never actually sent — see below |
| `EMAIL_FROM` | optional | e.g. `One Space <noreply@yourdomain.com>`; the address must be a verified sender in Brevo |

Set these for the **Production** environment at minimum; add Preview/
Development values too if you want preview deployments to work fully (point
them at a separate dev database so preview branches can't touch production
data).

### Email (Brevo)

Email is sent via Brevo's HTTP API (`src/lib/mailer.ts`), not SMTP — this
matters for Vercel specifically, since serverless functions run from a pool
of shared, changing IPs with no fixed address to allowlist. If you turn on
Brevo's **Authorized IPs** security feature (Settings → Security →
Authorized IPs), you must **deactivate it for API keys**, or production
sends will intermittently fail with an "unrecognised IP" error from
whichever IP that invocation happened to run from.

Get `BREVO_API_KEY` from Brevo's **Settings → SMTP & API → API Keys** tab
(not the "SMTP" tab — that's a different, SMTP-only credential this app
doesn't use). Scope it to **Transactional email: All**, nothing else.

### OAuth redirect URIs

If using Google/GitHub sign-in, register this redirect URI with each
provider, using your real `APP_URL`:

```
{APP_URL}/api/auth/callback/google
{APP_URL}/api/auth/callback/github
```

## 3. Deploy

Connect the repo in the [Vercel dashboard](https://vercel.com/new) (or `vercel --prod`
from the CLI). No build settings need to change — Vercel auto-detects
Next.js. `npm run build` does **not** touch Postgres (per this project's own
convention — see `AGENTS.md`), so a build with an unreachable or
not-yet-migrated database still succeeds.

## 4. Apply migrations

Migrations are a separate step from the build — run once against the
production database, from your machine (or any CI step with network access
to it):

```bash
DATABASE_URL="<production pooled URL>" DIRECT_URL="<production direct URL>" npx prisma migrate deploy
```

Do this once before the first deploy goes live, and again after every deploy
that adds a new migration under `prisma/migrations/`. Never run
`prisma migrate dev` against production — it's for generating new
migrations locally only, and can prompt to reset the database if it detects
drift.

## 5. Verify

After deploying:

- Load the production URL and confirm the marketing page renders.
- Register a test account and confirm the verification email actually
  arrives (check Brevo's dashboard — no separate "logs" view for the API,
  but a non-2xx response throws in `sendEmail` and will show up in Vercel's
  function logs).
- Sign in via any OAuth providers you configured.
