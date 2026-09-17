import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function initials(name?: string | null, email?: string | null) {
  if (name) {
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return email?.slice(0, 2).toUpperCase() ?? "?";
}

export function UserMenu({
  user,
}: {
  user: { name?: string | null; email?: string | null; image?: string | null };
}) {
  return (
    <Link
      href="/dashboard/settings"
      className="flex max-w-40 items-center gap-2 rounded-full outline-none ring-primary/40 focus-visible:ring-2 sm:max-w-48"
    >
      <Avatar className="size-9 shrink-0">
        <AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
        <AvatarFallback className="bg-primary text-primary-foreground">
          {initials(user.name, user.email)}
        </AvatarFallback>
      </Avatar>
      <span className="hidden truncate text-sm font-medium sm:inline">
        {user.name ?? user.email}
      </span>
    </Link>
  );
}
