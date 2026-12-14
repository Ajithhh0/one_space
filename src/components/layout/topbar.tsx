"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { isNavItemActive, navItems } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Logo } from "@/components/layout/logo";
import { SignOutButton } from "@/components/layout/sign-out-button";

export function Topbar({
  user,
}: {
  user: { name?: string | null; email?: string | null; image?: string | null };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = navItems.find((item) => isNavItemActive(item.href, item.exact, pathname));

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background px-4 sm:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon" className="sm:hidden" aria-label="Open menu" />
          }
        >
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="flex h-16 items-center px-6 text-left">
            <Link href="/dashboard" onClick={() => setOpen(false)}>
              <Logo />
            </Link>
          </SheetTitle>
          <nav className="flex-1 space-y-1 px-3 py-2">
            {navItems.map((item) => {
              const active = isNavItemActive(item.href, item.exact, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border p-3">
            <SignOutButton
              variant="ghost"
              className="w-full justify-start gap-3 px-3 text-muted-foreground hover:text-foreground"
            />
          </div>
        </SheetContent>
      </Sheet>

      <Link href="/dashboard" aria-label="Go to dashboard" className="sm:hidden">
        <Logo size={24} showText={false} />
      </Link>

      <h1 className="flex-1 truncate text-base font-semibold sm:text-lg">
        {current?.label ?? "Dashboard"}
      </h1>

      <ThemeToggle />
      <UserMenu user={user} />
    </header>
  );
}
