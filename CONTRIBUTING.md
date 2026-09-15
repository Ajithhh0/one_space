# Contributing

Thanks for considering a contribution to One Space.

## Development setup

1. Follow the "Getting started" section in [README.md](README.md) to get a
   local database and `.env` configured.
2. `npm run dev` to start the app.
3. `npm run lint` and `npm run typecheck` before opening a PR — CI runs both,
   plus a production build.

## Making changes

- Keep pull requests focused; unrelated cleanup makes review harder.
- Database schema changes go through `npx prisma migrate dev --name <change>`
  so a migration file is committed alongside the schema change.
- New Server Actions that touch user data should call `requireUserId()` (see
  `src/lib/session.ts`) and scope every query by `userId`.
- Match the existing patterns: Server Actions for mutations, Zod schemas in
  `src/lib/validations/` shared between client forms and server validation,
  shadcn/ui primitives in `src/components/ui/`.

## Reporting issues

Open a GitHub issue with steps to reproduce. For security issues, please
avoid filing a public issue — see below.

## Security

If you find a security vulnerability, please report it privately rather than
opening a public issue, so a fix can go out before the details are public.
