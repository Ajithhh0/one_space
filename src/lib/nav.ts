import { CheckSquare, LayoutDashboard, NotebookPen, Settings, ShoppingCart, Wallet } from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/notes", label: "Notes", icon: NotebookPen, exact: false },
  { href: "/dashboard/todos", label: "To-dos", icon: CheckSquare, exact: false },
  { href: "/dashboard/grocery", label: "Grocery", icon: ShoppingCart, exact: false },
  { href: "/dashboard/money-tracker", label: "Money Tracker", icon: Wallet, exact: false },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, exact: false },
] as const;

export function isNavItemActive(itemHref: string, exact: boolean, pathname: string) {
  return exact ? pathname === itemHref : pathname.startsWith(itemHref);
}
