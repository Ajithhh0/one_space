"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";
import { isNavItemActive, navItems } from "@/lib/nav";

// Dashboard is just a shortcuts/stats hub to these same destinations — on
// mobile it isn't worth a permanent tab of its own; it's reached via the
// logo in the topbar instead (see Topbar).
const mobileNavItems = navItems.filter((item) => item.href !== "/dashboard");

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background sm:hidden">
      {mobileNavItems.map((item) => {
        const active = isNavItemActive(item.href, item.exact, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="mobile-nav-active-pill"
                className="absolute inset-x-2 top-0.5 h-0.5 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <item.icon className="size-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
