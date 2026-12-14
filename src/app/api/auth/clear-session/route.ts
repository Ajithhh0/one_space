import { signOut } from "@/auth";

// Clears a session cookie whose user no longer exists in the DB (e.g. after
// a duplicate-account cleanup). requireUserId() redirects here instead of
// straight to /login, because (auth)/layout.tsx redirects any request with
// a valid-looking session cookie back to /dashboard — without clearing the
// cookie first, that bounce becomes an infinite loop.
export async function GET() {
  await signOut({ redirectTo: "/login" });
}
