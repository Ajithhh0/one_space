<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project context (One Space)

Personal tracker: Notes, To-dos, Grocery lists, and a Money Tracker (bank
accounts, credit cards + EMIs, loans, per-user custom categories with
monthly budgets). Auth.js v5 (email/password + Google/GitHub OAuth).

Stack: Prisma 7 (`@prisma/adapter-pg`, client output at
`src/generated/prisma`), Postgres, Zod + React Hook Form, Tailwind v4 +
shadcn/ui, Base UI primitives.

Conventions and gotchas learned the hard way:
- Every Server Action touching user data calls `requireUserId()`
  (`src/lib/session.ts`) and scopes queries by that `userId` — `proxy.ts`
  (this version's renamed `middleware.ts`) only gates `/dashboard/:path*`
  and isn't a substitute.
- Zod schemas live in `src/lib/validations/`, shared by client forms and
  server validation.
- DB schema changes: edit `schema.prisma` → `npx prisma migrate dev --name X`
  → `npx prisma generate`. `npm run dev`/`build` never touch Postgres; only
  `db:migrate`/`db:deploy` do.
- A dialog rendered inside another `<form>` must be a JSX sibling of that
  form, not a child — its submit bubbles through the React tree (not the DOM
  tree) even when portaled, and will double-submit the outer form.
- Base UI's `<Select.Value>` shows the raw value unless given a `children`
  render function — it doesn't auto-resolve the matching item's label.
- A list shared across sibling tabs (e.g. Money Tracker's sub-tabs) must be
  lifted into the parent's `useState`, not kept as a child's own local
  state, or sibling tabs never see updates to it.
