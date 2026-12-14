import { cache } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// React's cache() memoizes per request: whichever Server Component (layout,
// page, or an action called during the same request) asks for a given
// userId first pays the DB round trip — every other call in that same
// request reuses the result for free. Queries against this DB run ~300ms
// even warm, so this matters: without it, layout.tsx's own user lookup and
// every requireUserId() call below would each re-fetch the same row.
export const getCachedUser = cache(async (userId: string) => {
  return prisma.user.findUnique({ where: { id: userId } });
});

export async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Not authenticated");
  }

  // The session cookie is a signed JWT, so it stays "valid" even if the
  // underlying User row is gone (e.g. deleted during a duplicate-account
  // cleanup) — without this check, every findUniqueOrThrow(userId) call
  // downstream throws P2025 and gets swallowed into a generic error page.
  const user = await getCachedUser(session.user.id);
  if (!user) {
    redirect("/api/auth/clear-session");
  }

  return session.user.id;
}

/** Like requireUserId(), but for the common case of also needing the row itself. */
export async function requireUser() {
  const userId = await requireUserId();
  return (await getCachedUser(userId))!;
}
